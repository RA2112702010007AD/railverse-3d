import { describe, expect, it } from 'vitest';
import {
  INDIAN_RAIL_METRICS,
  createBookingSchema,
  formatInr,
  trainSearchSchema,
} from '../src/index.js';

describe('@railverse/shared domain schemas & constants', () => {
  it('uses authentic Indian Broad Gauge & LHB real-metre metrics', () => {
    expect(INDIAN_RAIL_METRICS.broadGaugeWidthM).toBe(1.676);
    expect(INDIAN_RAIL_METRICS.lhbCoachLengthM).toBe(23.54);
    expect(INDIAN_RAIL_METRICS.lhbCoachWidthM).toBe(3.24);
  });

  it('validates train search defaults and upper-cases station codes', () => {
    const parsed = trainSearchSchema.parse({ from: 'ju', to: 'jsm', date: '2027-10-14' });
    expect(parsed.from).toBe('JU');
    expect(parsed.to).toBe('JSM');
  });

  it('rejects empty passenger list in booking payload', () => {
    const res = createBookingSchema.safeParse({
      trainNumber: '12490',
      coachNumber: 'C3',
      berthCodes: ['12A'],
      departureDate: '2027-10-14',
      passengers: [],
    });
    expect(res.success).toBe(false);
  });

  it('formats INR amounts with Indian grouping', () => {
    expect(formatInr(48500)).toBe('₹48,500');
  });
});
