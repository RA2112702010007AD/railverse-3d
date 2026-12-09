import crypto from 'node:crypto';
import type {
  CreatePaymentIntentRequest,
  PaymentIntentDTO,
  PaymentProvider,
  RefundRequest,
  VerifyPaymentRequest,
} from '@railverse/shared';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';

const SANDBOX_NOTICE =
  'SIMULATED PAYMENT SANDBOX — NO REAL FUNDS OR CARD DETAILS COLLECTED OR STORED';

/**
 * Sandbox payment gateway supporting the complete simulated lifecycle:
 * INITIATED -> PENDING -> SUCCEEDED | FAILED -> REFUND_REQUESTED -> REFUNDED
 */
export class MockPaymentProvider implements PaymentProvider {
  public readonly providerName = 'MockPaymentProvider';
  private readonly intents = new Map<string, PaymentIntentDTO>();

  public async createPaymentIntent(
    request: CreatePaymentIntentRequest
  ): Promise<PaymentIntentDTO> {
    const id = `pay_${crypto.randomBytes(6).toString('hex')}`;
    const providerRef = `SIM-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const now = new Date().toISOString();

    const intent: PaymentIntentDTO = {
      id,
      bookingId: request.bookingId,
      amountInr: request.amountInr,
      currency: 'INR',
      method: request.method,
      status: 'INITIATED',
      isSimulated: true,
      sandboxNotice: SANDBOX_NOTICE,
      providerRef,
      upiDeepLink:
        request.method === 'UPI'
          ? `upi://pay?pa=sandbox@railverse&pn=RAILVERSE3D_DEMO&am=${request.amountInr}&tr=${providerRef}`
          : undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.intents.set(id, intent);
    return { ...intent };
  }

  public async markPaymentPending(paymentIntentId: string): Promise<PaymentIntentDTO> {
    const intent = this.intents.get(paymentIntentId);
    if (!intent) throw new NotFoundError(`PaymentIntent ${paymentIntentId}`);
    if (intent.status !== 'INITIATED' && intent.status !== 'PENDING') {
      throw new ConflictError(`Cannot mark payment in status ${intent.status} as PENDING`);
    }
    intent.status = 'PENDING';
    intent.updatedAt = new Date().toISOString();
    return { ...intent };
  }

  public async verifyPayment(request: VerifyPaymentRequest): Promise<PaymentIntentDTO> {
    const intent = this.intents.get(request.paymentIntentId);
    if (!intent) throw new NotFoundError(`PaymentIntent ${request.paymentIntentId}`);

    if (intent.status === 'REFUND_REQUESTED' || intent.status === 'REFUNDED') {
      throw new ConflictError(`Cannot verify payment in status ${intent.status}`);
    }

    const now = new Date().toISOString();
    if (request.simulateFailure) {
      intent.status = 'FAILED';
      intent.failureReason = 'Simulated gateway decline requested by sandbox client';
      intent.updatedAt = now;
      return { ...intent };
    }

    intent.status = 'SUCCEEDED';
    intent.failureReason = undefined;
    intent.updatedAt = now;
    return { ...intent };
  }

  public async requestRefund(request: RefundRequest): Promise<PaymentIntentDTO> {
    const intent = this.intents.get(request.paymentIntentId);
    if (!intent) throw new NotFoundError(`PaymentIntent ${request.paymentIntentId}`);

    if (intent.status === 'REFUNDED') return { ...intent };
    if (intent.status !== 'SUCCEEDED' && intent.status !== 'REFUND_REQUESTED') {
      throw new ConflictError(
        `Refund can only be requested for SUCCEEDED payments (current: ${intent.status})`
      );
    }

    const now = new Date().toISOString();
    intent.status = 'REFUND_REQUESTED';
    intent.refundAmountInr = Math.min(intent.amountInr, Math.max(0, request.amountInr));
    intent.refundReason = request.reason ?? 'Customer requested demo refund';
    intent.refundRequestedAt = intent.refundRequestedAt ?? now;
    intent.updatedAt = now;
    return { ...intent };
  }

  public async refundPayment(
    paymentIntentId: string,
    amountInr: number
  ): Promise<PaymentIntentDTO> {
    const intent = this.intents.get(paymentIntentId);
    if (!intent) throw new NotFoundError(`PaymentIntent ${paymentIntentId}`);

    if (
      intent.status !== 'SUCCEEDED' &&
      intent.status !== 'REFUND_REQUESTED' &&
      intent.status !== 'REFUNDED'
    ) {
      throw new ConflictError(`Cannot refund payment in status ${intent.status}`);
    }

    const now = new Date().toISOString();
    if (!intent.refundRequestedAt) {
      intent.refundRequestedAt = now;
    }
    intent.status = 'REFUNDED';
    intent.refundAmountInr = Math.min(intent.amountInr, Math.max(0, amountInr));
    intent.refundCompletedAt = now;
    intent.updatedAt = now;
    return { ...intent };
  }

  public async getIntent(paymentIntentId: string): Promise<PaymentIntentDTO | null> {
    const found = this.intents.get(paymentIntentId);
    return found ? { ...found } : null;
  }

  public async listPaymentsByBooking(bookingId: string): Promise<PaymentIntentDTO[]> {
    return Array.from(this.intents.values())
      .filter((p) => p.bookingId === bookingId)
      .map((p) => ({ ...p }));
  }

  public listAllIntents(): PaymentIntentDTO[] {
    return Array.from(this.intents.values()).map((p) => ({ ...p }));
  }
}
