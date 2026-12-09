import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('Payment Sandbox & 6-State Lifecycle (/api/v1/payments)', () => {
  it('supports INITIATED -> PENDING -> SUCCEEDED -> REFUND_REQUESTED -> REFUNDED', async () => {
    const bkgRes = await request(app)
      .post('/api/v1/bookings')
      .send({
        trainNumber: '14810',
        coachNumber: 'B1',
        preferredBerthCode: '17-LB',
        departureDate: '2027-12-01',
        passengers: [{ fullName: 'Sanya Kapoor', age: 28, gender: 'F', berthPreference: 'LOWER' }],
      });
    expect(bkgRes.status).toBe(201);
    const bookingId = bkgRes.body.data.id as string;
    const bookingRef = bkgRes.body.data.bookingReference as string;
    expect(bookingRef).toMatch(/^RV-DEMO-[A-F0-9]{4}-[A-F0-9]{4}$/);

    // 1. INITIATED
    const intentRes = await request(app)
      .post('/api/v1/payments/intent')
      .send({ bookingId, method: 'UPI' });
    expect(intentRes.status).toBe(201);
    expect(intentRes.body.data.status).toBe('INITIATED');
    expect(intentRes.body.data.isSimulated).toBe(true);
    expect(intentRes.body.data.sandboxNotice).toContain('NO REAL FUNDS OR CARD DETAILS');
    const intentId = intentRes.body.data.id as string;

    // 2. PENDING
    const pendingRes = await request(app).post(`/api/v1/payments/${intentId}/pending`);
    expect(pendingRes.status).toBe(200);
    expect(pendingRes.body.data.status).toBe('PENDING');

    // 3. SUCCEEDED
    const verifyRes = await request(app)
      .post('/api/v1/payments/verify')
      .send({ paymentIntentId: intentId });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.payment.status).toBe('SUCCEEDED');
    expect(verifyRes.body.data.booking.status).toBe('CONFIRMED');

    // 4. REFUND_REQUESTED
    const reqRefundRes = await request(app)
      .post(`/api/v1/payments/${intentId}/refund-request`)
      .send({ reason: 'User testing sandbox refund' });
    expect(reqRefundRes.status).toBe(200);
    expect(reqRefundRes.body.data.status).toBe('REFUND_REQUESTED');

    // 5. REFUNDED (complete)
    const compRefundRes = await request(app)
      .post(`/api/v1/payments/${intentId}/refund-complete`)
      .send({ reason: 'Refund settled in sandbox' });
    expect(compRefundRes.status).toBe(200);
    expect(compRefundRes.body.data.payment.status).toBe('REFUNDED');
    expect(compRefundRes.body.data.cancellation.status).toBe('REFUNDED');
    expect(compRefundRes.body.data.payment.refundAmountInr).toBeGreaterThan(0);

    // Lookup via demo verification reference endpoint
    const lookupRes = await request(app).get(`/api/v1/bookings/ref/${encodeURIComponent(bookingRef)}`);
    expect(lookupRes.status).toBe(200);
    expect(lookupRes.body.data.status).toBe('REFUNDED');
  });

  it('supports unsuccessful payment (INITIATED -> PENDING -> FAILED) and releases demo inventory', async () => {
    const beforeCoach = await request(app).get('/api/v1/coaches/14810/A1');
    const availBefore = beforeCoach.body.data.availableUnits as number;

    const bkgRes = await request(app)
      .post('/api/v1/bookings')
      .send({
        trainNumber: '14810',
        coachNumber: 'A1',
        departureDate: '2027-12-03',
        passengers: [{ fullName: 'Devansh Joshi', age: 33, gender: 'M', berthPreference: 'LOWER' }],
      });
    expect(bkgRes.status).toBe(201);
    const bookingId = bkgRes.body.data.id as string;

    const duringCoach = await request(app).get('/api/v1/coaches/14810/A1');
    expect(duringCoach.body.data.availableUnits).toBe(availBefore - 1);

    const intentRes = await request(app)
      .post('/api/v1/payments/intent')
      .send({ bookingId, method: 'CARD' });
    expect(intentRes.body.data.status).toBe('INITIATED');

    await request(app).post(`/api/v1/payments/${intentRes.body.data.id}/pending`);

    const failRes = await request(app)
      .post('/api/v1/payments/verify')
      .send({ paymentIntentId: intentRes.body.data.id, simulateFailure: true });
    expect(failRes.status).toBe(402);
    expect(failRes.body.error.code).toBe('PAYMENT_FAILED');
    expect(failRes.body.error.details.payment.status).toBe('FAILED');
    expect(failRes.body.error.details.booking.status).toBe('FAILED');

    const afterCoach = await request(app).get('/api/v1/coaches/14810/A1');
    expect(afterCoach.body.data.availableUnits).toBe(availBefore);
  });
});
