import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('RAILVERSE 3D API v1', () => {
  it('GET /api/v1/health returns provider and service metadata', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.providers.railway).toBe('DemoRailwayProvider');
    expect(res.body.data.providers.payment).toBe('MockPaymentProvider');
  });

  it('GET /api/v1/trains/search returns Thar Heritage Express with 3 cutaway coaches', async () => {
    const res = await request(app)
      .get('/api/v1/trains/search')
      .query({ from: 'JU', to: 'JSM', date: '2027-10-14' });

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    const express = res.body.data[0];
    expect(express.trainNumber).toBe('12490');
    expect(express.coaches).toHaveLength(3);
  });

  it('GET /api/v1/coaches/14810 exposes all 6 Indian coach classes independently', async () => {
    const res = await request(app).get('/api/v1/coaches/14810');
    expect(res.status).toBe(200);
    const codes = res.body.data.map((c: { classCode: string }) => c.classCode);
    expect(codes).toEqual(['SL', '3A', '2A', '1A', 'CC', 'EC']);
    expect(res.body.data[0].isIllustrativeLayout).toBe(true);

    const single = await request(app).get('/api/v1/coaches/14810/B1');
    expect(single.status).toBe(200);
    expect(single.body.data.classCode).toBe('3A');
    expect(single.body.data.berths).toHaveLength(64);
  });

  it('supports simulated berth allocation from 3D preference, mock payment, and cancellation', async () => {
    const createRes = await request(app)
      .post('/api/v1/bookings')
      .send({
        trainNumber: '12490',
        coachNumber: 'C3',
        preferredBerthCode: '12A',
        departureDate: '2027-10-14',
        passengers: [
          { fullName: 'Aarav Rathore', age: 29, gender: 'M', berthPreference: 'WINDOW' },
        ],
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.bookingReference).toMatch(/^RV-DEMO-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(createRes.body.data.isDemoBooking).toBe(true);
    expect(createRes.body.data.preferredBerthCode).toBe('12A');
    expect(createRes.body.data.berthCodes).toHaveLength(1);
    expect(createRes.body.data.allocationNote).toContain('Simulated demo allocation');
    const bookingId = createRes.body.data.id as string;

    const intentRes = await request(app)
      .post('/api/v1/payments/intent')
      .send({ bookingId, method: 'UPI' });
    expect(intentRes.status).toBe(201);

    const verifyRes = await request(app)
      .post('/api/v1/payments/verify')
      .send({ paymentIntentId: intentRes.body.data.id });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.booking.status).toBe('CONFIRMED');

    const cancelRes = await request(app)
      .post(`/api/v1/cancellations/${bookingId}`)
      .send({ reason: 'Schedule change' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.refundAmountInr).toBeGreaterThan(0);
  });
});
