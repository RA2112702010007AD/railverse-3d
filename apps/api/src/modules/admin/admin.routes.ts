import { Router } from 'express';
import {
  adminCreateStationSchema,
  adminCreateTrainSchema,
  adminUpdateCoachSchema,
  adminUpdateScheduleSchema,
  adminUpdateTrainSchema,
  adminUpdateUserSchema,
  type AdminOverviewDTO,
  type BookingStatus,
  type ClassInventoryMetricDTO,
  type CoachClassCode,
  type PaginatedResult,
} from '@railverse/shared';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { validateRequest } from '../../middleware/validate.js';
import {
  demoRailwayProvider,
  getPaymentProvider,
  getRailwayProvider,
  mockPaymentProvider,
} from '../../providers/ProviderRegistry.js';
import { asyncHandler, getParam } from '../../utils/asyncHandler.js';
import { authService } from '../auth/auth.service.js';
import { getBookingEngine } from '../bookings/bookingEngineRegistry.js';

export const adminRouter = Router();

const DEMO_METRICS_NOTICE =
  'SIMULATED DEMO OPERATIONAL METRICS — NOT REAL INDIAN RAILWAYS / IRCTC DATA';

function paginateList<T>(all: T[], rawPage: unknown, rawLimit: unknown): PaginatedResult<T> {
  const page = Math.max(1, Number(rawPage ?? 1) || 1);
  const limit = Math.min(50, Math.max(1, Number(rawLimit ?? 10) || 10));
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;
  return {
    items: all.slice(offset, offset + limit),
    total,
    page: safePage,
    limit,
    totalPages,
  };
}

// Strict RBAC guard: every administration endpoint requires valid JWT + server-verified ADMIN role
adminRouter.use(authenticate, requireRole('ADMIN'));

adminRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const trains = demoRailwayProvider.listAllTrainsAdmin();
    const stations = await demoRailwayProvider.getStations();
    const engine = getBookingEngine();
    const bookings = await engine.listAllBookings();
    const recentAuditLogs = await engine.listRecentAuditLogs(25);
    const payments = mockPaymentProvider.listAllIntents();

    const activeDemoTrains = trains.filter((t) => t.isActive !== false).length;
    const deactivatedDemoTrains = trains.length - activeDemoTrains;

    const statusBreakdown: Record<BookingStatus, number> = {
      INITIATED: 0,
      PENDING_PAYMENT: 0,
      CONFIRMED: 0,
      FAILED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };
    let totalDemoRevenueInr = 0;

    for (const b of bookings) {
      statusBreakdown[b.status] += 1;
      if (b.status === 'CONFIRMED') {
        totalDemoRevenueInr += b.fare.totalFareInr;
      }
    }

    // Also include SUCCEEDED sandbox payments not yet reconciled if distinct
    const paidSucceededCount = payments.filter((p) => p.status === 'SUCCEEDED').length;

    const classMap = new Map<CoachClassCode, ClassInventoryMetricDTO>();
    const classOrder: CoachClassCode[] = ['1A', '2A', '3A', 'SL', 'CC', 'EC'];
    for (const code of classOrder) {
      classMap.set(code, {
        classCode: code,
        coachesCount: 0,
        totalUnits: 0,
        availableUnits: 0,
        allocatedUnits: 0,
      });
    }
    for (const t of trains) {
      if (t.isActive === false) continue;
      for (const c of t.coaches) {
        const entry = classMap.get(c.classCode);
        if (entry) {
          entry.coachesCount += 1;
          entry.totalUnits += c.totalUnits;
          entry.availableUnits += c.availableUnits;
          entry.allocatedUnits += Math.max(0, c.totalUnits - c.availableUnits);
        }
      }
    }

    const users = authService.listSanitizedUsers(new Map());

    const overview: AdminOverviewDTO = {
      isSimulated: true,
      metricsNotice: DEMO_METRICS_NOTICE,
      railwayProvider: getRailwayProvider().providerName,
      paymentProvider: getPaymentProvider().providerName,
      activeTrains: activeDemoTrains,
      activeDemoTrains,
      deactivatedDemoTrains,
      totalStations: stations.length,
      registeredUsers: users.length,
      totalBookings: bookings.length,
      totalDemoBookings: bookings.length,
      confirmedBookings: statusBreakdown.CONFIRMED,
      totalDemoRevenueInr,
      statusBreakdown,
      classInventory: Array.from(classMap.values()).filter((m) => m.coachesCount > 0),
      recentAuditLogs,
    };

    res.json({
      success: true,
      data: {
        ...overview,
        sandboxSucceededPayments: paidSucceededCount,
      },
    });
  })
);

// ---- Train Management (Create, Update, Deactivate, Search, Pagination) ----

adminRouter.get(
  '/trains',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : 'all';

    const filtered = demoRailwayProvider.listAllTrainsAdmin().filter((t) => {
      const isAct = t.isActive !== false;
      if (statusFilter === 'active' && !isAct) return false;
      if (statusFilter === 'inactive' && isAct) return false;
      if (search) {
        const hay = `${t.trainNumber} ${t.name} ${t.originCode} ${t.destinationCode} ${t.journeyName}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({
      success: true,
      data: paginateList(filtered, req.query.page, req.query.limit),
      meta: { isSimulated: true, notice: DEMO_METRICS_NOTICE },
    });
  })
);

adminRouter.post(
  '/trains',
  validateRequest({ body: adminCreateTrainSchema }),
  asyncHandler(async (req, res) => {
    const created = demoRailwayProvider.createDemoTrain(req.body);
    await getBookingEngine().recordAudit({
      entityType: 'Train',
      entityId: created.id,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_TRAIN_CREATED',
      nextState: 'ACTIVE',
      metadata: { trainNumber: created.trainNumber, name: created.name },
    });
    res.status(201).json({ success: true, data: created });
  })
);

adminRouter.patch(
  '/trains/:trainNumber',
  validateRequest({ body: adminUpdateTrainSchema }),
  asyncHandler(async (req, res) => {
    const trainNumber = getParam(req, 'trainNumber');
    const updated = demoRailwayProvider.updateDemoTrain(trainNumber, req.body);
    await getBookingEngine().recordAudit({
      entityType: 'Train',
      entityId: updated.id,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: req.body.isActive === false ? 'ADMIN_TRAIN_DEACTIVATED' : 'ADMIN_TRAIN_UPDATED',
      nextState: updated.isActive ? 'ACTIVE' : 'INACTIVE',
      metadata: { trainNumber, patch: req.body },
    });
    res.json({ success: true, data: updated });
  })
);

adminRouter.patch(
  '/trains/:trainNumber/deactivate',
  asyncHandler(async (req, res) => {
    const trainNumber = getParam(req, 'trainNumber');
    const updated = demoRailwayProvider.updateDemoTrain(trainNumber, { isActive: false });
    await getBookingEngine().recordAudit({
      entityType: 'Train',
      entityId: updated.id,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_TRAIN_DEACTIVATED',
      previousState: 'ACTIVE',
      nextState: 'INACTIVE',
      metadata: { trainNumber },
    });
    res.json({ success: true, data: updated });
  })
);

// ---- Station Management ----

adminRouter.get(
  '/stations',
  asyncHandler(async (req, res) => {
    const q = typeof req.query.search === 'string' ? req.query.search : undefined;
    const list = await demoRailwayProvider.getStations(q);
    res.json({ success: true, data: paginateList(list, req.query.page, req.query.limit) });
  })
);

adminRouter.post(
  '/stations',
  validateRequest({ body: adminCreateStationSchema }),
  asyncHandler(async (req, res) => {
    const created = demoRailwayProvider.createStation(req.body);
    await getBookingEngine().recordAudit({
      entityType: 'Station',
      entityId: created.id,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_STATION_CREATED',
      metadata: { code: created.code, name: created.name },
    });
    res.status(201).json({ success: true, data: created });
  })
);

// ---- Demo Schedules ----

adminRouter.get(
  '/schedules',
  asyncHandler(async (_req, res) => {
    const trains = demoRailwayProvider.listAllTrainsAdmin();
    const schedules = await Promise.all(
      trains.map(async (t) => ({
        trainNumber: t.trainNumber,
        trainName: t.name,
        departureTime: t.departureTime,
        arrivalTime: t.arrivalTime,
        departureDate: t.departureDate,
        platform: t.boardingPlatform,
        isActive: t.isActive !== false,
        stops: await demoRailwayProvider.getRouteStops(t.trainNumber),
      }))
    );
    res.json({ success: true, data: schedules });
  })
);

adminRouter.patch(
  '/schedules/:trainNumber',
  validateRequest({ body: adminUpdateScheduleSchema }),
  asyncHandler(async (req, res) => {
    const trainNumber = getParam(req, 'trainNumber');
    const updatedStops = demoRailwayProvider.updateRouteStops(trainNumber, req.body.stops);
    await getBookingEngine().recordAudit({
      entityType: 'TrainRoute',
      entityId: trainNumber,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_SCHEDULE_UPDATED',
      metadata: { trainNumber, stopCount: updatedStops.length },
    });
    res.json({ success: true, data: updatedStops });
  })
);

// ---- Class, Coach & Berth Inventory Management ----

adminRouter.get(
  '/inventory',
  asyncHandler(async (req, res) => {
    const trainFilter = typeof req.query.trainNumber === 'string' ? req.query.trainNumber : '';
    const classFilter = typeof req.query.classCode === 'string' ? req.query.classCode : 'ALL';

    const trains = demoRailwayProvider.listAllTrainsAdmin().filter((t) =>
      trainFilter ? t.trainNumber === trainFilter : true
    );

    const rows = trains.flatMap((t) =>
      t.coaches
        .filter((c) => (classFilter !== 'ALL' ? c.classCode === classFilter : true))
        .map((c) => ({
          trainNumber: t.trainNumber,
          trainName: t.name,
          isTrainActive: t.isActive !== false,
          coachNumber: c.coachNumber,
          classCode: c.classCode,
          className: c.className,
          fareInr: c.fareInr,
          totalUnits: c.totalUnits,
          availableUnits: c.availableUnits,
          reservedOrUnavailableUnits: Math.max(0, c.totalUnits - c.availableUnits),
          sampleBerths: c.berths.slice(0, 12).map((b) => ({
            code: b.code,
            position: b.position,
            status: b.status,
          })),
        }))
    );

    res.json({ success: true, data: paginateList(rows, req.query.page, req.query.limit) });
  })
);

adminRouter.patch(
  '/coaches/:trainNumber/:coachNumber',
  validateRequest({ body: adminUpdateCoachSchema }),
  asyncHandler(async (req, res) => {
    const trainNumber = getParam(req, 'trainNumber');
    const coachNumber = getParam(req, 'coachNumber');
    const coach = demoRailwayProvider.updateCoachInventory(trainNumber, coachNumber, req.body);
    await getBookingEngine().recordAudit({
      entityType: 'TrainCoach',
      entityId: coach.id,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_COACH_UPDATED',
      metadata: { trainNumber, coachNumber, patch: req.body },
    });
    res.json({ success: true, data: coach });
  })
);

// ---- Bookings & Cancellations Management ----

adminRouter.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const classCode = typeof req.query.classCode === 'string' ? req.query.classCode : 'ALL';

    const bookings = (await getBookingEngine().listAllBookings()).filter((b) => {
      if (status !== 'ALL' && b.status !== status) return false;
      if (classCode !== 'ALL' && b.classCode !== classCode) return false;
      if (search) {
        const passengerNames = b.passengers.map((p) => p.fullName).join(' ');
        const hay = `${b.bookingReference} ${b.trainNumber} ${b.trainName} ${passengerNames}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({
      success: true,
      data: paginateList(bookings, req.query.page, req.query.limit),
      meta: { isSimulated: true, notice: DEMO_METRICS_NOTICE },
    });
  })
);

adminRouter.get(
  '/cancellations',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const bookings = (await getBookingEngine().listAllBookings()).filter((b) => {
      if (b.status !== 'CANCELLED' && b.status !== 'REFUNDED') return false;
      if (search) {
        const hay = `${b.bookingReference} ${b.trainNumber} ${b.passengers.map((p) => p.fullName).join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({
      success: true,
      data: paginateList(bookings, req.query.page, req.query.limit),
    });
  })
);

// ---- Sandbox Payments Management ----

adminRouter.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    const method = typeof req.query.method === 'string' ? req.query.method : 'ALL';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

    const list = mockPaymentProvider.listAllIntents().filter((p) => {
      if (status !== 'ALL' && p.status !== status) return false;
      if (method !== 'ALL' && p.method !== method) return false;
      if (search) {
        const hay = `${p.id} ${p.providerRef} ${p.bookingId}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const totalDemoSucceededInr = list
      .filter((p) => p.status === 'SUCCEEDED')
      .reduce((sum, p) => sum + p.amountInr, 0);

    res.json({
      success: true,
      data: paginateList(list, req.query.page, req.query.limit),
      meta: { isSimulated: true, totalDemoSucceededInr },
    });
  })
);

// ---- User Management (Sanitized PII) ----

adminRouter.get(
  '/users',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const role = typeof req.query.role === 'string' ? req.query.role : 'ALL';

    const bookings = await getBookingEngine().listAllBookings();
    const counts = new Map<string, number>();
    for (const b of bookings) {
      counts.set(b.userId, (counts.get(b.userId) ?? 0) + 1);
    }

    const users = authService.listSanitizedUsers(counts).filter((u) => {
      if (role !== 'ALL' && u.role !== role) return false;
      if (search) {
        const hay = `${u.fullName} ${u.email} ${u.id}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({ success: true, data: paginateList(users, req.query.page, req.query.limit) });
  })
);

adminRouter.patch(
  '/users/:userId',
  validateRequest({ body: adminUpdateUserSchema }),
  asyncHandler(async (req, res) => {
    const userId = getParam(req, 'userId');
    const updated = authService.updateUserByAdmin(userId, req.user!.userId, req.body);
    await getBookingEngine().recordAudit({
      entityType: 'User',
      entityId: userId,
      actorId: req.user!.userId,
      requestId: req.requestId,
      action: 'ADMIN_USER_UPDATED',
      nextState: updated.isActive ? 'ACTIVE' : 'SUSPENDED',
      metadata: { targetUserId: userId, role: updated.role, isActive: updated.isActive },
    });
    res.json({ success: true, data: updated });
  })
);

// ---- Audit Logs (Search, Filter, Pagination) ----

adminRouter.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const action = typeof req.query.action === 'string' ? req.query.action.trim().toUpperCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const logs = (await getBookingEngine().listRecentAuditLogs(500)).filter((l) => {
      if (action && action !== 'ALL' && l.action.toUpperCase() !== action) return false;
      if (search) {
        const hay = `${l.action} ${l.entityType} ${l.entityId} ${l.actorId ?? ''} ${JSON.stringify(l.metadata ?? {})}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({ success: true, data: paginateList(logs, req.query.page, req.query.limit) });
  })
);
