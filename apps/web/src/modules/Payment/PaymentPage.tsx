import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Landmark,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  formatInr,
  type FareBreakdownDTO,
  type PaymentMethod,
  type PaymentStatus,
} from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { StepProgressBar } from '../../components/ui/StepProgressBar';
import { railwayApi } from '../../services/railwayApi';
import { useBookingStore } from '../../store/useBookingStore';

const SANDBOX_STEPS: Array<{ key: PaymentStatus; label: string }> = [
  { key: 'INITIATED', label: 'Payment Initiated' },
  { key: 'PENDING', label: 'Payment Pending' },
  { key: 'SUCCEEDED', label: 'Payment Successful' },
  { key: 'FAILED', label: 'Payment Failed' },
];

export function PaymentPage() {
  const navigate = useNavigate();
  const train = useBookingStore((s) => s.train);
  const activeTrainNumber = useBookingStore((s) => s.activeTrainNumber);
  const loadTrain = useBookingStore((s) => s.loadTrain);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const passengers = useBookingStore((s) => s.passengers);
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);

  useEffect(() => {
    if (!train) {
      void loadTrain(activeTrainNumber);
    }
  }, [train, activeTrainNumber, loadTrain]);

  const coach = getActiveCoach();
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [sandboxVpa, setSandboxVpa] = useState('sandbox@railverse');
  const [processing, setProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [fare, setFare] = useState<FareBreakdownDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!train || !coach) return;
    void railwayApi.calculateFare(train.trainNumber, coach.classCode, 1).then(setFare);
  }, [train, coach]);

  const handlePay = async (simulateFailure = false) => {
    if (!train || !coach || !selectedBerth) return;
    setProcessing(true);
    setError(null);
    setPaymentStatus('INITIATED');

    try {
      const booking = await railwayApi.createBooking({
        trainNumber: train.trainNumber,
        coachNumber: coach.coachNumber,
        preferredBerthCode: selectedBerth.code,
        departureDate: train.departureDate,
        passengers: passengers.map((p, idx) =>
          idx === 0 ? { ...p, berthPreference: selectedBerth.position } : p
        ),
      });

      const intent = await railwayApi.createPaymentIntent(booking.id, method);
      setPaymentStatus(intent.status);

      const pendingIntent = await railwayApi.markPaymentPending(intent.id);
      setPaymentStatus(pendingIntent.status);

      const res = await railwayApi.verifyPayment(intent.id, simulateFailure);
      setPaymentStatus(res.payment.status);
      navigate(`/ticket/${encodeURIComponent(res.booking.bookingReference ?? res.booking.pnr)}`);
    } catch (err) {
      if (simulateFailure) {
        setPaymentStatus('FAILED');
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Simulated payment failed; held demo inventory released.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <PageShell
      title="Sandbox Checkout"
      subtitle="Provider-independent MockPaymentProvider — no real money or real card data accepted."
    >
      <StepProgressBar activeStep="payment" />

      {/* Explicit Simulated Payment Disclaimer */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/12 px-4 py-3 text-xs text-amber-100">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#E6D38A]" />
          <span>
            <strong>SIMULATED PAYMENT SANDBOX:</strong> Zero real card details (PAN/CVV) are
            collected or stored. Use the test controls below to simulate both approved and failed
            payments.
          </span>
        </div>
        <Badge tone="champagne">MockPaymentProvider</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="space-y-6 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-white">Select Simulated Payment Method</h2>
            {paymentStatus && (
              <Badge
                tone={
                  paymentStatus === 'SUCCEEDED'
                    ? 'emerald'
                    : paymentStatus === 'FAILED'
                      ? 'danger'
                      : 'champagne'
                }
              >
                Status: {paymentStatus}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'UPI' as const, label: 'UPI Sandbox', icon: Smartphone },
              { id: 'CARD' as const, label: 'Test Card Token', icon: CreditCard },
              { id: 'NETBANKING' as const, label: 'NetBanking Demo', icon: Landmark },
            ].map((item) => {
              const Icon = item.icon;
              const active = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMethod(item.id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-semibold transition ${
                    active
                      ? 'border-[#E6D38A] bg-[#E6D38A]/15 text-[#E6D38A]'
                      : 'border-white/12 bg-white/5 text-stone-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {method === 'UPI' && (
            <label className="block">
              <span className="text-xs text-stone-400">
                Simulated Sandbox Handle (no real UPI account debited)
              </span>
              <input
                value={sandboxVpa}
                onChange={(e) => setSandboxVpa(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
              />
            </label>
          )}

          {method === 'CARD' && (
            <div className="rounded-xl border border-emerald-400/25 bg-[#090B0E]/80 p-4 text-xs text-stone-300">
              <p className="font-semibold text-emerald-300">
                Sandbox Token Only · Zero Real Card Collection
              </p>
              <p className="mt-1 text-stone-400">
                Uses pre-provisioned mock token{' '}
                <span className="font-mono text-[#E6D38A]">SIM-TOKEN-VISA-DEMO</span>. No card
                numbers, CVV, or expiry fields are collected or persisted.
              </p>
            </div>
          )}

          {method === 'NETBANKING' && (
            <div className="rounded-xl border border-white/10 bg-[#090B0E]/80 p-4 text-xs text-stone-300">
              Simulated NetBanking Gateway: instant approve or decline test token (no external bank
              redirect).
            </div>
          )}

          {/* Live Payment Lifecycle Indicator */}
          {paymentStatus && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SANDBOX_STEPS.map((st) => {
                const isCurrent = paymentStatus === st.key;
                const isFail = st.key === 'FAILED';
                return (
                  <div
                    key={st.key}
                    className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
                      isCurrent
                        ? isFail
                          ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                          : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/10 bg-black/30 text-stone-400'
                    }`}
                  >
                    {st.label}
                  </div>
                );
              })}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3.5 text-xs text-rose-200"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div className="space-y-1">
                <p className="font-semibold">Simulated Payment Declined ({paymentStatus ?? 'FAILED'})</p>
                <p>{error}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              variant="emerald"
              size="lg"
              disabled={processing}
              onClick={() => void handlePay(false)}
              className="flex-1"
            >
              <CheckCircle2 className="h-4 w-4" />
              {processing
                ? 'Processing Sandbox Payment...'
                : `Simulate Successful Payment (${fare ? formatInr(fare.totalFareInr) : ''})`}
            </Button>

            <Button
              type="button"
              variant="danger"
              size="lg"
              disabled={processing}
              onClick={() => void handlePay(true)}
            >
              <AlertTriangle className="h-4 w-4" />
              Simulate Failed Payment
            </Button>
          </div>

          {paymentStatus === 'FAILED' && (
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => {
                setPaymentStatus(null);
                setError(null);
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset Sandbox & Retry
            </Button>
          )}
        </GlassPanel>

        <GlassPanel variant="champagne" className="p-6 lg:col-span-5">
          <Badge tone="champagne">DEMO BOOKING SNAPSHOT</Badge>
          <h3 className="mt-3 text-lg font-bold text-white">{train?.name}</h3>
          <p className="mt-1 text-xs text-stone-300">
            {train?.originName} → {train?.destinationName} · {train?.departureDate}
          </p>
          <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-xs text-stone-300">
            <div className="flex justify-between">
              <span>Coach / 3D Preference</span>
              <span className="font-mono font-semibold text-white">
                {coach?.coachNumber} · {selectedBerth?.code}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Traveler</span>
              <span className="font-semibold text-white">{passengers[0]?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span>Demo Fare</span>
              <span className="font-mono font-semibold text-[#E6D38A]">
                {fare ? formatInr(fare.totalFareInr) : 'Calculating...'}
              </span>
            </div>
          </div>
          <p className="mt-4 rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] leading-relaxed text-stone-300">
            After approval, RAILVERSE 3D issues a simulated <strong>DEMO TICKET</strong> (
            <span className="font-mono text-[#E6D38A]">RV-DEMO-*</span>) with a verification QR
            code. Not valid for real Indian Railways travel.
          </p>
        </GlassPanel>
      </div>
    </PageShell>
  );
}
