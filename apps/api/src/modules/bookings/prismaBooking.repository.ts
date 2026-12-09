import { Prisma, type PrismaClient } from '@prisma/client';
import type {
  AuditLogDTO,
  BerthDTO,
  BookingDTO,
  BookingStatus,
  CancellationDTO,
  PassengerInputDTO,
  PaymentIntentDTO,
} from '@railverse/shared';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import {
  DEMO_ALLOCATION_NOTE,
  DEMO_DOCUMENT_NOTICE,
  fromPrismaClassCode,
  generateDemoBookingReference,
  passengerFingerprint,
  toPrismaClassCode,
  type BookingExecutionContext,
  type BookingRepository,
  type CreateBookingTransactionPayload,
  type CreateBookingTransactionResult,
} from './booking.types.js';

type PrismaBookingGraph = Prisma.BookingGetPayload<{
  include: {
    train: { include: { origin: true; destination: true; classes: true } };
    passengers: true;
    auditLogs: true;
  };
}>;

/**
 * PostgreSQL + Prisma transactional repository utilizing Serializable transactions and row-level
 * SELECT ... FOR UPDATE locking on Availability & CoachSeat rows to guarantee zero double-allocation.
 */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  private mapBookingGraph(row: PrismaBookingGraph): BookingDTO {
    const classCode = fromPrismaClassCode(row.classCode);
    const matchingClass = row.train.classes.find((c) => c.classCode === row.classCode);
    const unitCount = Math.max(1, row.berthCodes.length || row.passengers.length);

    return {
      id: row.id,
      bookingReference: row.bookingReference,
      pnr: row.pnr,
      isDemoBooking: row.isDemoBooking,
      documentNotice: row.documentNotice,
      userId: row.userId,
      trainNumber: row.train.trainNumber,
      trainName: row.train.name,
      journeyName: row.train.journeyName,
      originCode: row.train.origin.code,
      originName: row.train.origin.name,
      destinationCode: row.train.destination.code,
      destinationName: row.train.destination.name,
      departureDate: row.departureDate,
      boardingTime: row.train.departureTime,
      platform: row.train.boardingPlatform,
      coachNumber: row.coachNumber,
      classCode,
      className: matchingClass?.className ?? classCode,
      berthCodes: row.berthCodes,
      preferredBerthCode: row.preferredBerthCode ?? undefined,
      allocationNote: row.allocationNote,
      idempotencyKey: row.idempotencyKey ?? undefined,
      passengers: row.passengers.map((p): PassengerInputDTO => ({
        fullName: p.fullName,
        age: p.age,
        gender: (p.gender as 'M' | 'F' | 'O') ?? 'M',
        berthPreference: p.berthPreference ?? undefined,
        idProofType: (p.idProofType as 'AADHAAR' | 'PASSPORT' | 'PAN' | undefined) ?? undefined,
      })),
      fare: {
        trainNumber: row.train.trainNumber,
        coachNumber: row.coachNumber,
        classCode,
        unitCount,
        baseFareInr: row.baseFareInr,
        cateringChargeInr: row.cateringInr,
        gstInr: row.gstInr,
        convenienceFeeInr: row.convenienceFeeInr,
        totalFareInr: row.totalFareInr,
        currency: 'INR',
      },
      status: row.status as BookingStatus,
      expiresAt: row.expiresAt?.toISOString(),
      createdAt: row.createdAt.toISOString(),
      confirmedAt: row.confirmedAt?.toISOString(),
      failedAt: row.failedAt?.toISOString(),
      cancelledAt: row.cancelledAt?.toISOString(),
      refundedAt: row.refundedAt?.toISOString(),
      auditLogs: row.auditLogs.map((l): AuditLogDTO => ({
        id: l.id,
        entityType: l.entityType,
        entityId: l.entityId,
        bookingId: l.bookingId ?? undefined,
        actorId: l.actorId ?? undefined,
        action: l.action,
        previousState: l.previousState ?? undefined,
        nextState: l.nextState ?? undefined,
        requestId: l.requestId ?? undefined,
        metadata: (l.metadata as Record<string, unknown> | null) ?? undefined,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  private async expireInsideTx(
    tx: Prisma.TransactionClient,
    now: Date
  ): Promise<string[]> {
    const expired = await tx.booking.findMany({
      where: {
        status: { in: ['INITIATED', 'PENDING_PAYMENT'] },
        expiresAt: { lte: now },
      },
      include: { passengers: true, train: true },
    });

    const ids: string[] = [];
    for (const b of expired) {
      const seatIds = b.passengers
        .map((p) => p.coachSeatId)
        .filter((sid): sid is string => Boolean(sid));

      if (seatIds.length > 0) {
        await tx.coachSeat.updateMany({
          where: { id: { in: seatIds } },
          data: { status: 'AVAILABLE' },
        });
      }

      const trainClass = await tx.trainClass.findUnique({
        where: { trainId_classCode: { trainId: b.trainId, classCode: b.classCode } },
      });
      if (trainClass) {
        const seatCount = Math.max(1, b.berthCodes.length);
        await tx.$executeRaw`
          UPDATE "Availability"
          SET "availableUnits" = LEAST("totalUnits", "availableUnits" + ${seatCount}),
              "lockedUnits" = GREATEST(0, "lockedUnits" - ${seatCount}),
              "version" = "version" + 1
          WHERE "journeyId" = ${b.journeyId} AND "trainClassId" = ${trainClass.id}
        `;
      }

      await tx.booking.update({
        where: { id: b.id },
        data: { status: 'FAILED', failedAt: now },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'Booking',
          entityId: b.id,
          bookingId: b.id,
          action: 'BOOKING_EXPIRED',
          previousState: b.status,
          nextState: 'FAILED',
          metadata: {
            reason: 'Payment window expired; locked inventory released',
            releasedSeats: b.berthCodes,
          },
        },
      });
      ids.push(b.id);
    }
    return ids;
  }

  public async expireStaleBookings(now: Date = new Date()): Promise<string[]> {
    return this.db.$transaction(
      (tx) => this.expireInsideTx(tx, now),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async createBookingAtomic(
    payload: CreateBookingTransactionPayload,
    allocateFn: (availableSeats: BerthDTO[]) => BerthDTO[]
  ): Promise<CreateBookingTransactionResult> {
    const { request, train, coach, fare, expiresAt, ctx } = payload;

    return this.db.$transaction(
      async (tx) => {
        await this.expireInsideTx(tx, new Date());

        if (request.idempotencyKey) {
          const existing = await tx.booking.findUnique({
            where: { idempotencyKey: request.idempotencyKey },
            include: {
              train: { include: { origin: true, destination: true, classes: true } },
              passengers: true,
              auditLogs: true,
            },
          });
          if (existing) {
            if (
              existing.train.trainNumber !== train.trainNumber ||
              existing.departureDate !== request.departureDate ||
              existing.coachNumber !== coach.coachNumber
            ) {
              throw new ConflictError(
                'Idempotency key has already been used for a different booking payload'
              );
            }
            return { booking: this.mapBookingGraph(existing), idempotentReplay: true };
          }
        }

        const trainRow = await tx.train.findUnique({
          where: { trainNumber: train.trainNumber },
        });
        if (!trainRow) throw new NotFoundError(`Train ${train.trainNumber}`);

        const journey = await tx.journey.upsert({
          where: {
            trainId_departureDate: {
              trainId: trainRow.id,
              departureDate: request.departureDate,
            },
          },
          update: {},
          create: {
            trainId: trainRow.id,
            departureDate: request.departureDate,
            status: 'SCHEDULED',
          },
        });

        const prismaClassCode = toPrismaClassCode(coach.classCode);
        const trainClass = await tx.trainClass.findUnique({
          where: { trainId_classCode: { trainId: trainRow.id, classCode: prismaClassCode } },
        });
        if (!trainClass) throw new NotFoundError(`Class ${coach.classCode}`);

        // Duplicate passenger reservation check for the same Journey
        const activeOnJourney = await tx.booking.findMany({
          where: {
            journeyId: journey.id,
            status: { in: ['INITIATED', 'PENDING_PAYMENT', 'CONFIRMED'] },
          },
          include: { passengers: true },
        });
        const existingFingerprints = new Set<string>();
        for (const row of activeOnJourney) {
          for (const p of row.passengers) {
            existingFingerprints.add(passengerFingerprint(p));
          }
        }
        for (const incoming of request.passengers) {
          if (existingFingerprints.has(passengerFingerprint(incoming))) {
            throw new ConflictError(
              `Duplicate reservation detected: ${incoming.fullName} already holds an active booking on ${train.trainNumber} (${request.departureDate})`
            );
          }
        }

        // Row-level PostgreSQL FOR UPDATE lock on Availability & CoachSeat rows
        await tx.$queryRaw`
          SELECT id FROM "Availability"
          WHERE "journeyId" = ${journey.id} AND "trainClassId" = ${trainClass.id}
          FOR UPDATE
        `;

        const coachRow = await tx.trainCoach.findUnique({
          where: { trainId_coachNumber: { trainId: trainRow.id, coachNumber: coach.coachNumber } },
        });
        if (!coachRow) throw new NotFoundError(`Coach ${coach.coachNumber}`);

        const seatRows = await tx.$queryRaw<
          Array<{
            id: string;
            code: string;
            berthNumber: number;
            row: number;
            column: number;
            bayNumber: number | null;
            position: string;
            status: string;
            fareInr: number;
            localX: number;
            localY: number;
            localZ: number;
            windowSide: string;
          }>
        >`
          SELECT id, code, "berthNumber", row, column, "bayNumber", position, status, "fareInr", "localX", "localY", "localZ", "windowSide"
          FROM "CoachSeat"
          WHERE "coachId" = ${coachRow.id} AND status = 'AVAILABLE'
          ORDER BY "berthNumber" ASC
          FOR UPDATE
        `;

        const availableDto: BerthDTO[] = seatRows.map((s) => ({
          id: s.id,
          code: s.code,
          berthNumber: s.berthNumber,
          row: s.row,
          column: s.column,
          bayNumber: s.bayNumber ?? undefined,
          position: s.position as BerthDTO['position'],
          status: 'AVAILABLE',
          fareInr: s.fareInr,
          localPosition: [s.localX, s.localY, s.localZ],
          cameraEyePosition: [s.localX, s.localY + 1, s.localZ * 0.5],
          cameraLookAt: [s.localX, s.localY + 1, s.windowSide === 'SOUTH' ? 12 : -12],
          windowSide: (s.windowSide === 'SOUTH' ? 'SOUTH' : 'NORTH'),
        }));

        const allocated = allocateFn(availableDto);
        const allocatedIds = allocated.map((b) => b.id);

        await tx.coachSeat.updateMany({
          where: { id: { in: allocatedIds } },
          data: { status: 'DEMO_RESERVED' },
        });

        await tx.$executeRaw`
          UPDATE "Availability"
          SET "availableUnits" = GREATEST(0, "availableUnits" - ${allocated.length}),
              "lockedUnits" = "lockedUnits" + ${allocated.length},
              "version" = "version" + 1
          WHERE "journeyId" = ${journey.id} AND "trainClassId" = ${trainClass.id}
        `;

        const bookingRef = generateDemoBookingReference();

        const created = await tx.booking.create({
          data: {
            bookingReference: bookingRef,
            pnr: bookingRef,
            isDemoBooking: true,
            documentNotice: DEMO_DOCUMENT_NOTICE,
            userId: request.userId,
            journeyId: journey.id,
            trainId: trainRow.id,
            coachNumber: coach.coachNumber,
            classCode: prismaClassCode,
            berthCodes: allocated.map((b) => b.code),
            preferredBerthCode: request.preferredBerthCode ?? request.berthCodes?.[0],
            allocationNote: DEMO_ALLOCATION_NOTE,
            departureDate: request.departureDate,
            baseFareInr: fare.baseFareInr,
            cateringInr: fare.cateringChargeInr,
            gstInr: fare.gstInr,
            convenienceFeeInr: fare.convenienceFeeInr,
            totalFareInr: fare.totalFareInr,
            idempotencyKey: request.idempotencyKey ?? null,
            status: 'PENDING_PAYMENT',
            expiresAt,
            passengers: {
              create: request.passengers.map((p, idx) => ({
                coachSeatId: allocated[idx]?.id ?? null,
                allocatedSeatCode: allocated[idx]?.code ?? 'WAITLIST',
                fullName: p.fullName,
                age: p.age,
                gender: p.gender,
                berthPreference: p.berthPreference ?? null,
                idProofType: p.idProofType ?? null,
              })),
            },
          },
          include: {
            train: { include: { origin: true, destination: true, classes: true } },
            passengers: true,
            auditLogs: true,
          },
        });

        await tx.auditLog.createMany({
          data: [
            {
              entityType: 'Booking',
              entityId: created.id,
              bookingId: created.id,
              actorId: ctx.actorId ?? request.userId,
              requestId: ctx.requestId ?? null,
              action: 'BOOKING_INITIATED',
              nextState: 'INITIATED',
              metadata: { bookingReference: bookingRef, trainNumber: train.trainNumber },
            },
            {
              entityType: 'Booking',
              entityId: created.id,
              bookingId: created.id,
              actorId: ctx.actorId ?? request.userId,
              requestId: ctx.requestId ?? null,
              action: 'BOOKING_PENDING_PAYMENT',
              previousState: 'INITIATED',
              nextState: 'PENDING_PAYMENT',
              metadata: { allocatedBerths: created.berthCodes, expiresAt: expiresAt.toISOString() },
            },
          ],
        });

        return { booking: this.mapBookingGraph(created), idempotentReplay: false };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async confirmBookingAtomic(
    bookingId: string,
    payment: PaymentIntentDTO,
    ctx: BookingExecutionContext
  ): Promise<BookingDTO> {
    return this.db.$transaction(
      async (tx) => {
        await this.expireInsideTx(tx, new Date());
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: {
            train: { include: { origin: true, destination: true, classes: true } },
            passengers: true,
            auditLogs: true,
          },
        });
        if (!booking) throw new NotFoundError(`Booking ${bookingId}`);
        if (booking.status === 'CONFIRMED') return this.mapBookingGraph(booking);
        if (booking.status !== 'PENDING_PAYMENT' && booking.status !== 'INITIATED') {
          throw new ConflictError(`Booking ${booking.bookingReference} is ${booking.status}`);
        }

        const trainClass = await tx.trainClass.findUnique({
          where: { trainId_classCode: { trainId: booking.trainId, classCode: booking.classCode } },
        });
        if (trainClass) {
          const seatCount = Math.max(1, booking.berthCodes.length);
          await tx.$executeRaw`
            UPDATE "Availability"
            SET "lockedUnits" = GREATEST(0, "lockedUnits" - ${seatCount}),
                "version" = "version" + 1
            WHERE "journeyId" = ${booking.journeyId} AND "trainClassId" = ${trainClass.id}
          `;
        }

        await tx.payment.upsert({
          where: { providerRef: payment.providerRef },
          update: { status: 'SUCCEEDED' },
          create: {
            bookingId: booking.id,
            amountInr: payment.amountInr,
            currency: payment.currency,
            method: payment.method,
            status: 'SUCCEEDED',
            providerRef: payment.providerRef,
          },
        });

        const updated = await tx.booking.update({
          where: { id: booking.id },
          data: { status: 'CONFIRMED', confirmedAt: new Date() },
          include: {
            train: { include: { origin: true, destination: true, classes: true } },
            passengers: true,
            auditLogs: true,
          },
        });

        await tx.auditLog.create({
          data: {
            entityType: 'Booking',
            entityId: booking.id,
            bookingId: booking.id,
            actorId: ctx.actorId ?? booking.userId,
            requestId: ctx.requestId ?? null,
            action: 'BOOKING_CONFIRMED',
            previousState: booking.status,
            nextState: 'CONFIRMED',
            metadata: { providerRef: payment.providerRef, amountInr: payment.amountInr },
          },
        });

        return this.mapBookingGraph(updated);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async failBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext,
    payment?: PaymentIntentDTO
  ): Promise<BookingDTO> {
    return this.db.$transaction(
      async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: {
            train: { include: { origin: true, destination: true, classes: true } },
            passengers: true,
            auditLogs: true,
          },
        });
        if (!booking) throw new NotFoundError(`Booking ${bookingId}`);
        if (booking.status === 'FAILED') return this.mapBookingGraph(booking);
        if (booking.status !== 'INITIATED' && booking.status !== 'PENDING_PAYMENT') {
          throw new ConflictError(`Cannot mark ${booking.status} booking as FAILED`);
        }

        const seatIds = booking.passengers
          .map((p) => p.coachSeatId)
          .filter((id): id is string => Boolean(id));
        if (seatIds.length > 0) {
          await tx.coachSeat.updateMany({
            where: { id: { in: seatIds } },
            data: { status: 'AVAILABLE' },
          });
        }

        const trainClass = await tx.trainClass.findUnique({
          where: { trainId_classCode: { trainId: booking.trainId, classCode: booking.classCode } },
        });
        if (trainClass) {
          const seatCount = Math.max(1, booking.berthCodes.length);
          await tx.$executeRaw`
            UPDATE "Availability"
            SET "availableUnits" = LEAST("totalUnits", "availableUnits" + ${seatCount}),
                "lockedUnits" = GREATEST(0, "lockedUnits" - ${seatCount}),
                "version" = "version" + 1
            WHERE "journeyId" = ${booking.journeyId} AND "trainClassId" = ${trainClass.id}
          `;
        }

        if (payment) {
          await tx.payment.upsert({
            where: { providerRef: payment.providerRef },
            update: { status: 'FAILED' },
            create: {
              bookingId: booking.id,
              amountInr: payment.amountInr,
              currency: payment.currency,
              method: payment.method,
              status: 'FAILED',
              providerRef: payment.providerRef,
            },
          });
        }

        const updated = await tx.booking.update({
          where: { id: booking.id },
          data: { status: 'FAILED', failedAt: new Date() },
          include: {
            train: { include: { origin: true, destination: true, classes: true } },
            passengers: true,
            auditLogs: true,
          },
        });

        await tx.auditLog.create({
          data: {
            entityType: 'Booking',
            entityId: booking.id,
            bookingId: booking.id,
            actorId: ctx.actorId ?? booking.userId,
            requestId: ctx.requestId ?? null,
            action: 'BOOKING_FAILED',
            previousState: booking.status,
            nextState: 'FAILED',
            metadata: { reason, releasedSeats: booking.berthCodes },
          },
        });

        return this.mapBookingGraph(updated);
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async cancelBookingAtomic(
    bookingId: string,
    reason: string,
    ctx: BookingExecutionContext
  ): Promise<CancellationDTO> {
    return this.db.$transaction(
      async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { passengers: true, payments: true },
        });
        if (!booking) throw new NotFoundError(`Booking ${bookingId}`);
        if (booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
          throw new ConflictError(`Booking is already ${booking.status}`);
        }
        if (booking.status === 'FAILED') {
          throw new ConflictError('Cannot cancel failed/expired booking');
        }

        const seatIds = booking.passengers
          .map((p) => p.coachSeatId)
          .filter((id): id is string => Boolean(id));
        if (seatIds.length > 0) {
          await tx.coachSeat.updateMany({
            where: { id: { in: seatIds } },
            data: { status: 'AVAILABLE' },
          });
        }

        const trainClass = await tx.trainClass.findUnique({
          where: { trainId_classCode: { trainId: booking.trainId, classCode: booking.classCode } },
        });
        if (trainClass) {
          const seatCount = Math.max(1, booking.berthCodes.length);
          const lockedDelta = booking.status === 'CONFIRMED' ? 0 : seatCount;
          await tx.$executeRaw`
            UPDATE "Availability"
            SET "availableUnits" = LEAST("totalUnits", "availableUnits" + ${seatCount}),
                "lockedUnits" = GREATEST(0, "lockedUnits" - ${lockedDelta}),
                "version" = "version" + 1
            WHERE "journeyId" = ${booking.journeyId} AND "trainClassId" = ${trainClass.id}
          `;
        }

        const paidPayment = booking.payments.find((p) => p.status === 'SUCCEEDED');
        const wasPaid = booking.status === 'CONFIRMED' || Boolean(paidPayment);
        const cancellationFeeInr = wasPaid ? Math.round(booking.totalFareInr * 0.1) : 0;
        const refundAmountInr = wasPaid
          ? Math.max(0, booking.totalFareInr - cancellationFeeInr)
          : 0;
        const now = new Date();
        const finalStatus = wasPaid ? 'REFUNDED' : 'CANCELLED';

        if (paidPayment) {
          await tx.payment.update({
            where: { id: paidPayment.id },
            data: { status: 'REFUNDED' },
          });
        }

        await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: finalStatus,
            cancelledAt: now,
            refundedAt: wasPaid ? now : null,
          },
        });

        const cancellation = await tx.cancellation.create({
          data: {
            bookingId: booking.id,
            bookingReference: booking.bookingReference,
            pnr: booking.pnr,
            reason,
            status: finalStatus,
            refundAmountInr,
            cancellationFeeInr,
            cancelledAt: now,
            refundedAt: wasPaid ? now : null,
          },
        });

        await tx.auditLog.create({
          data: {
            entityType: 'Booking',
            entityId: booking.id,
            bookingId: booking.id,
            actorId: ctx.actorId ?? booking.userId,
            requestId: ctx.requestId ?? null,
            action: wasPaid ? 'BOOKING_REFUNDED' : 'BOOKING_CANCELLED',
            previousState: booking.status,
            nextState: finalStatus,
            metadata: { reason, refundAmountInr, cancellationFeeInr },
          },
        });

        return {
          id: cancellation.id,
          bookingId: cancellation.bookingId,
          bookingReference: cancellation.bookingReference,
          pnr: cancellation.pnr,
          reason: cancellation.reason,
          status: finalStatus,
          refundAmountInr: cancellation.refundAmountInr,
          cancellationFeeInr: cancellation.cancellationFeeInr,
          cancelledAt: cancellation.cancelledAt.toISOString(),
          refundedAt: cancellation.refundedAt?.toISOString(),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  }

  public async getBookingById(bookingId: string): Promise<BookingDTO | null> {
    await this.expireStaleBookings(new Date());
    const row = await this.db.booking.findUnique({
      where: { id: bookingId },
      include: {
        train: { include: { origin: true, destination: true, classes: true } },
        passengers: true,
        auditLogs: { orderBy: { createdAt: 'asc' } },
      },
    });
    return row ? this.mapBookingGraph(row) : null;
  }

  public async getBookingByReference(reference: string): Promise<BookingDTO | null> {
    await this.expireStaleBookings(new Date());
    const normalized = reference.trim().toUpperCase();
    const row = await this.db.booking.findFirst({
      where: {
        OR: [{ bookingReference: normalized }, { pnr: normalized }],
      },
      include: {
        train: { include: { origin: true, destination: true, classes: true } },
        passengers: true,
        auditLogs: { orderBy: { createdAt: 'asc' } },
      },
    });
    return row ? this.mapBookingGraph(row) : null;
  }

  public async listBookingsByUser(userId: string): Promise<BookingDTO[]> {
    await this.expireStaleBookings(new Date());
    const rows = await this.db.booking.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        train: { include: { origin: true, destination: true, classes: true } },
        passengers: true,
        auditLogs: { orderBy: { createdAt: 'asc' } },
      },
    });
    return rows.map((r) => this.mapBookingGraph(r));
  }

  public async listAllBookings(): Promise<BookingDTO[]> {
    await this.expireStaleBookings(new Date());
    const rows = await this.db.booking.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        train: { include: { origin: true, destination: true, classes: true } },
        passengers: true,
        auditLogs: { orderBy: { createdAt: 'asc' } },
      },
    });
    return rows.map((r) => this.mapBookingGraph(r));
  }

  public async getAuditLogsForBooking(bookingId: string): Promise<AuditLogDTO[]> {
    const rows = await this.db.auditLog.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((l) => ({
      id: l.id,
      entityType: l.entityType,
      entityId: l.entityId,
      bookingId: l.bookingId ?? undefined,
      actorId: l.actorId ?? undefined,
      action: l.action,
      previousState: l.previousState ?? undefined,
      nextState: l.nextState ?? undefined,
      requestId: l.requestId ?? undefined,
      metadata: (l.metadata as Record<string, unknown> | null) ?? undefined,
      createdAt: l.createdAt.toISOString(),
    }));
  }

  public async listRecentAuditLogs(limit = 50): Promise<AuditLogDTO[]> {
    const rows = await this.db.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((l) => ({
      id: l.id,
      entityType: l.entityType,
      entityId: l.entityId,
      bookingId: l.bookingId ?? undefined,
      actorId: l.actorId ?? undefined,
      action: l.action,
      previousState: l.previousState ?? undefined,
      nextState: l.nextState ?? undefined,
      requestId: l.requestId ?? undefined,
      metadata: (l.metadata as Record<string, unknown> | null) ?? undefined,
      createdAt: l.createdAt.toISOString(),
    }));
  }
}
