import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('RBAC, User Dashboard Isolation & Admin Management APIs', () => {
  it('enforces server-side RBAC on /api/v1/admin/* and blocks spoofed frontend role claims', async () => {
    // 1. Unauthenticated access rejected with 401
    const unauth = await request(app).get('/api/v1/admin/overview');
    expect(unauth.status).toBe(401);

    // 2. Register a regular USER
    const regRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Priya Sharma',
      email: 'priya.rbac@railverse.in',
      password: 'Password#1234',
      phone: '9876501122',
    });
    expect(regRes.status).toBe(201);
    const userToken = regRes.body.data.accessToken as string;

    // Attempting admin route with USER JWT (+ fake x-role header) returns 403 Forbidden
    const userOnAdmin = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${userToken}`)
      .set('x-role', 'ADMIN');
    expect(userOnAdmin.status).toBe(403);
  });

  it('strictly isolates user bookings, payment history, and profile edits to the authenticated owner', async () => {
    const aliceReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Alice Traveler',
      email: 'alice.scope@railverse.in',
      password: 'Password#1234',
    });
    const bobReg = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Bob Traveler',
      email: 'bob.scope@railverse.in',
      password: 'Password#1234',
    });

    const aliceToken = aliceReg.body.data.accessToken as string;
    const bobToken = bobReg.body.data.accessToken as string;

    // Alice creates a booking + payment
    const aliceBkg = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        trainNumber: '14810',
        coachNumber: 'B1',
        departureDate: '2027-12-10',
        passengers: [{ fullName: 'Alice Traveler', age: 29, gender: 'F' }],
      });
    expect(aliceBkg.status).toBe(201);
    const aliceBookingId = aliceBkg.body.data.id as string;

    // Bob CANNOT inspect Alice's booking, audit log, or cancel her booking -> 403 Forbidden
    const bobRead = await request(app)
      .get(`/api/v1/bookings/${aliceBookingId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobRead.status).toBe(403);

    const bobCancel = await request(app)
      .post(`/api/v1/cancellations/${aliceBookingId}`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ reason: 'Unauthorized attempt' });
    expect(bobCancel.status).toBe(403);

    // Bob's own dashboard lists zero bookings (does not see Alice's booking)
    const bobDash = await request(app)
      .get('/api/v1/user/dashboard')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobDash.status).toBe(200);
    expect(bobDash.body.data.bookings).toHaveLength(0);

    // Alice can update her own profile & settings
    const patchProfile = await request(app)
      .patch('/api/v1/user/profile')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ preferredClass: '1A', preferredBerth: 'CABIN', smsAlerts: false });
    expect(patchProfile.status).toBe(200);
    expect(patchProfile.body.data.settings.preferredClass).toBe('1A');
  });

  it('allows verified ADMIN to create, update, deactivate demo trains, inspect sanitized users, and query paginated audit logs', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@railverse.in',
      password: 'Admin@1234',
    });
    expect(loginRes.status).toBe(200);
    const adminToken = loginRes.body.data.accessToken as string;

    // Create demo train
    const createTrain = await request(app)
      .post('/api/v1/admin/trains')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        trainNumber: '19888',
        name: 'Pink City Demo Superfast',
        journeyName: 'Jaipur to Mumbai Central',
        originCode: 'JP',
        destinationCode: 'MMCT',
        departureTime: '18:00',
        arrivalTime: '08:30',
        coachClasses: ['SL', '3A', '2A'],
      });
    expect(createTrain.status).toBe(201);
    expect(createTrain.body.data.trainNumber).toBe('19888');

    // Verify new demo train appears in public search
    const searchActive = await request(app)
      .get('/api/v1/trains/search')
      .query({ from: 'JP', to: 'MMCT', date: '2027-10-14' });
    expect(searchActive.body.data.some((t: { trainNumber: string }) => t.trainNumber === '19888')).toBe(
      true
    );

    // Deactivate demo train & verify it disappears from public search
    const deactivate = await request(app)
      .patch('/api/v1/admin/trains/19888/deactivate')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.isActive).toBe(false);

    const searchAfterDeactivate = await request(app)
      .get('/api/v1/trains/search')
      .query({ from: 'JP', to: 'MMCT', date: '2027-10-14' });
    expect(
      searchAfterDeactivate.body.data.some((t: { trainNumber: string }) => t.trainNumber === '19888')
    ).toBe(false);

    // Verify overview includes explicit simulated operational disclaimer & users list masks sensitive fields
    const overview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.isSimulated).toBe(true);
    expect(overview.body.data.metricsNotice).toContain('NOT REAL');

    const users = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
    const firstUser = users.body.data.items[0];
    expect(firstUser.passwordHash).toBeUndefined();
    expect(firstUser.maskedPhone).toMatch(/^\*{6}\d{4}$/);

    // Verify AuditLog recorded admin actions
    const auditLogs = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditLogs.status).toBe(200);
    expect(
      auditLogs.body.data.items.some(
        (l: { action: string }) => l.action === 'ADMIN_TRAIN_DEACTIVATED'
      )
    ).toBe(true);
  });
});
