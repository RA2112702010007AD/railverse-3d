import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { BookingEngineService } from '../src/modules/bookings/booking.engine.js';
import { InMemoryTransactionalBookingRepository } from '../src/modules/bookings/inMemoryBooking.repository.js';
import { DemoRailwayProvider } from '../src/providers/railway/DemoRailwayProvider.js';

describe('BookingEngineService (9-step workflow, concurrency, safety & audit logs)', () => {
  function createIsolatedEngine() {
    const provider = new DemoRailwayProvider();
    const repo = new InMemoryTransactionalBookingRepository(provider);
    const engine = new BookingEngineService(provider, repo);
    return { provider, repo, engine };
  }

  it('validates journey, class, passengers, creates non-IRCTC demo reference and writes audit logs', async () => {
    const { engine } = createIsolatedEngine();

    await expect(
      engine.initiateAndCreateBooking({
        userId: 'usr-1',
        trainNumber: '14810',
        coachNumber: 'B1',
        classCode: 'SL', // mismatch! B1 is 3A
        departureDate: '2027-10-14',
        passengers: [{ fullName: 'Rohan Mehta', age: 30, gender: 'M' }],
      })
    ).rejects.toThrow(/belongs to class 3A/i);

    await expect(
      engine.initiateAndCreateBooking({
        userId: 'usr-1',
        trainNumber: '14810',
        coachNumber: 'B1',
        originCode: 'JSM',
        destinationCode: 'JP', // reversed stop order!
        departureDate: '2027-10-14',
        passengers: [{ fullName: 'Rohan Mehta', age: 30, gender: 'M' }],
      })
    ).rejects.toThrow(/Invalid journey segment/i);

    await expect(
      engine.initiateAndCreateBooking({
        userId: 'usr-1',
        trainNumber: '14810',
        coachNumber: 'B1',
        departureDate: '2027-02-30', // impossible calendar date
        passengers: [{ fullName: 'Rohan Mehta', age: 30, gender: 'M' }],
      })
    ).rejects.toThrow(/Invalid calendar date/i);

    const result = await engine.initiateAndCreateBooking({
      userId: 'usr-1',
      trainNumber: '14810',
      coachNumber: 'B1',
      classCode: '3A',
      originCode: 'JP',
      destinationCode: 'JSM',
      preferredBerthCode: '17-LB',
      departureDate: '2027-10-14',
      passengers: [
        { fullName: 'Rohan Mehta', age: 30, gender: 'M', berthPreference: 'LOWER' },
      ],
    });

    expect(result.booking.bookingReference).toMatch(/^RV-DEMO-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(result.booking.pnr).not.toMatch(/^\d{10}$/);
    expect(result.booking.isDemoBooking).toBe(true);
    expect(result.booking.documentNotice).toContain('NOT A VALID INDIAN RAILWAYS TRAVEL DOCUMENT');
    expect(result.booking.status).toBe('PENDING_PAYMENT');
    expect(result.booking.fare.totalFareInr).toBeGreaterThan(0);

    const audit = await engine.getAuditLogsForBooking(result.booking.id);
    expect(audit.map((a) => a.action)).toEqual([
      'BOOKING_INITIATED',
      'BOOKING_PENDING_PAYMENT',
    ]);
  });

  it('enforces idempotency keys even under concurrent requests and blocks payload mismatch reuse', async () => {
    const { engine, provider } = createIsolatedEngine();
    const initialCoach = await provider.getCoachAvailability('14810', 'B1');
    const beforeAvail = initialCoach!.availableUnits;

    const req = {
      userId: 'usr-idem',
      trainNumber: '14810',
      coachNumber: 'B1',
      departureDate: '2027-10-15',
      idempotencyKey: 'idem-key-0001',
      passengers: [{ fullName: 'Meera Nair', age: 27, gender: 'F' as const }],
    };

    const [first, second] = await Promise.all([
      engine.initiateAndCreateBooking(req),
      engine.initiateAndCreateBooking(req),
    ]);

    expect(first.booking.bookingReference).toBe(second.booking.bookingReference);
    expect([first.idempotentReplay, second.idempotentReplay].sort()).toEqual([false, true]);

    const afterCoach = await provider.getCoachAvailability('14810', 'B1');
    expect(afterCoach!.availableUnits).toBe(beforeAvail - 1);

    // Reusing key with a different coach fails with ConflictError
    await expect(
      engine.initiateAndCreateBooking({
        ...req,
        coachNumber: 'S1',
      })
    ).rejects.toThrow(/Idempotency key/i);
  });

  it('prevents duplicate passenger reservations on the same train and date', async () => {
    const { engine } = createIsolatedEngine();

    await engine.initiateAndCreateBooking({
      userId: 'usr-dup',
      trainNumber: '14810',
      coachNumber: 'S1',
      departureDate: '2027-11-01',
      passengers: [{ fullName: 'Vikram Singh', age: 35, gender: 'M' }],
    });

    await expect(
      engine.initiateAndCreateBooking({
        userId: 'usr-dup-2',
        trainNumber: '14810',
        coachNumber: 'B1',
        departureDate: '2027-11-01',
        passengers: [{ fullName: 'vikram  singh', age: 35, gender: 'M' }],
      })
    ).rejects.toThrow(/Duplicate reservation/i);
  });

  it('prevents overbooking under high concurrency and keeps every allocated seat unique', async () => {
    const { engine, provider } = createIsolatedEngine();
    const coach = await provider.getCoachAvailability('14810', 'H1'); // 1A has 20 available units
    const totalAvail = coach!.availableUnits;

    // 15 concurrent bookings x 2 passengers = 30 seats demanded (> available seats!)
    const attempts = Array.from({ length: 15 }, (_, idx) =>
      engine
        .initiateAndCreateBooking({
          userId: `usr-race-${idx}`,
          trainNumber: '14810',
          coachNumber: 'H1',
          departureDate: '2027-12-20',
          passengers: [
            { fullName: `Guest A ${idx}`, age: 25 + idx, gender: 'M' },
            { fullName: `Guest B ${idx}`, age: 24 + idx, gender: 'F' },
          ],
        })
        .then((res) => ({ ok: true as const, booking: res.booking }))
        .catch((err: Error) => ({ ok: false as const, message: err.message }))
    );

    const outcomes = await Promise.all(attempts);
    const succeeded = outcomes.filter((o) => o.ok);
    const failed = outcomes.filter((o) => !o.ok);

    expect(succeeded.length).toBe(Math.floor(totalAvail / 2));
    expect(failed.length).toBe(15 - succeeded.length);

    const allAllocatedBerths = succeeded.flatMap((s) => s.booking.berthCodes);
    expect(new Set(allAllocatedBerths).size).toBe(allAllocatedBerths.length);

    const finalCoach = await provider.getCoachAvailability('14810', 'H1');
    expect(finalCoach!.availableUnits).toBe(totalAvail % 2);
  });

  it('expires unpaid bookings cleanly and releases held inventory back to available pool', async () => {
    const { engine, provider } = createIsolatedEngine();
    const beforeCoach = await provider.getCoachAvailability('14810', 'E1');
    const initialAvail = beforeCoach!.availableUnits;

    const { booking } = await engine.initiateAndCreateBooking({
      userId: 'usr-exp',
      trainNumber: '14810',
      coachNumber: 'E1',
      departureDate: '2027-11-18',
      expiresInSeconds: 1,
      passengers: [{ fullName: 'Neha Verma', age: 24, gender: 'F' }],
    });

    const lockedSnap = await engine.getAvailabilitySnapshot('14810', 'E1', '2027-11-18');
    expect(lockedSnap?.lockedUnits).toBe(1);

    await new Promise((r) => setTimeout(r, 1100));
    const expiredIds = await engine.expireStaleBookings(new Date());
    expect(expiredIds).toContain(booking.id);

    const reloaded = await engine.getBookingById(booking.id);
    expect(reloaded?.status).toBe('FAILED');
    expect(reloaded?.auditLogs?.some((l) => l.action === 'BOOKING_EXPIRED')).toBe(true);

    const afterCoach = await provider.getCoachAvailability('14810', 'E1');
    expect(afterCoach!.availableUnits).toBe(initialAvail);
  });

  it('handles full REST API payment failure -> FAILED (inventory restored) and paid confirm -> REFUNDED', async () => {
    const app = createApp();

    // Case 1: Payment failure releases seats & transitions PENDING_PAYMENT -> FAILED
    const res1 = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'api-idem-fail-01')
      .send({
        trainNumber: '14810',
        coachNumber: 'C1',
        departureDate: '2027-10-19',
        passengers: [{ fullName: 'Kabir Sen', age: 31, gender: 'M', berthPreference: 'WINDOW' }],
      });
    expect(res1.status).toBe(201);
    const id1 = res1.body.data.id as string;

    const intent1 = await request(app)
      .post('/api/v1/payments/intent')
      .send({ bookingId: id1, method: 'CARD' });
    expect(intent1.status).toBe(201);

    const failVerify = await request(app)
      .post('/api/v1/payments/verify')
      .send({ paymentIntentId: intent1.body.data.id, simulateFailure: true });
    expect(failVerify.status).toBe(402);

    const checkFailed = await request(app).get(`/api/v1/bookings/${id1}`);
    expect(checkFailed.status).toBe(200);
    expect(checkFailed.body.data.status).toBe('FAILED');

    // Case 2: Confirm + Cancel triggers REFUNDED status & audit log
    const res2 = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'api-idem-refund-01')
      .send({
        trainNumber: '14810',
        coachNumber: 'C1',
        departureDate: '2027-10-19',
        passengers: [{ fullName: 'Ananya Rao', age: 29, gender: 'F', berthPreference: 'AISLE' }],
      });
    expect(res2.status).toBe(201);
    const id2 = res2.body.data.id as string;

    const intent2 = await request(app)
      .post('/api/v1/payments/intent')
      .send({ bookingId: id2, method: 'UPI' });
    const okVerify = await request(app)
      .post('/api/v1/payments/verify')
      .send({ paymentIntentId: intent2.body.data.id });
    expect(okVerify.status).toBe(200);
    expect(okVerify.body.data.booking.status).toBe('CONFIRMED');

    const cancel2 = await request(app)
      .post(`/api/v1/cancellations/${id2}`)
      .send({ reason: 'Trip postponed' });
    expect(cancel2.status).toBe(200);
    expect(cancel2.body.data.status).toBe('REFUNDED');
    expect(cancel2.body.data.refundAmountInr).toBeGreaterThan(0);

    const audit2 = await request(app).get(`/api/v1/bookings/${id2}/audit`);
    expect(audit2.status).toBe(200);
    const actions = audit2.body.data.map((a: { action: string }) => a.action);
    expect(actions).toEqual([
      'BOOKING_INITIATED',
      'BOOKING_PENDING_PAYMENT',
      'BOOKING_CONFIRMED',
      'BOOKING_CANCELLED',
      'BOOKING_REFUNDED',
    ]);
  });
});
