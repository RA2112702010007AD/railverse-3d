import type { PaymentProvider, RailwayProvider } from '@railverse/shared';
import { env } from '../config/env.js';
import { DemoRailwayProvider } from './railway/DemoRailwayProvider.js';
import { MockPaymentProvider } from './payment/MockPaymentProvider.js';

const demoRailwayProvider = new DemoRailwayProvider();
const mockPaymentProvider = new MockPaymentProvider();

export function getRailwayProvider(): RailwayProvider {
  switch (env.RAILWAY_PROVIDER) {
    case 'demo':
    default:
      return demoRailwayProvider;
  }
}

export function getPaymentProvider(): PaymentProvider {
  switch (env.PAYMENT_PROVIDER) {
    case 'mock':
    default:
      return mockPaymentProvider;
  }
}

export { demoRailwayProvider, mockPaymentProvider };
