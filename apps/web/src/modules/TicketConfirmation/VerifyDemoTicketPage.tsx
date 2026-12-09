import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatInr, type BookingDTO, type PaymentIntentDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

export function VerifyDemoTicketPage() {
  const { ref } = useParams();
  const navigate = useNavigate();
  const [lookupInput, setLookupInput] = useState(ref ?? '');
  const [booking, setBooking] = useState<BookingDTO | null>(null);
  const [payments, setPayments] = useState<PaymentIntentDTO[]>([]);
  const [loading, setLoading] = useState(Boolean(ref));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLookupInput(ref ?? '');
    if (!ref) {
      setBooking(null);
      setPayments([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void railwayApi
      .getBookingByReference(ref)
      .then(async (found) => {
        if (cancelled) return;
        setBooking(found);
        try {
          const payList = await railwayApi.getBookingPayments(found.id);
          if (!cancelled) setPayments(payList);
        } catch {
          if (!cancelled) setPayments([]);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setBooking(null);
          setPayments([]);
          setError(err instanceof Error ? err.message : 'Demo reference not found');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ref]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = lookupInput.trim();
    if (trimmed) {
      navigate(`/verify/${encodeURIComponent(trimmed)}`);
    }
  };

  const latestPayment = payments[payments.length - 1];

  return (
    <PageShell
      title="Verify Demo Booking Reference"
      subtitle="RAILVERSE 3D QR verification endpoint for simulated railway reservations."
    >
      <div className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-100">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#E6D38A]" />
        <span>
          DEMO TICKET — NOT VALID FOR TRAVEL. Verification confirms simulated demo ledger state
          only and carries no Indian Railways / IRCTC travel authority.
        </span>
      </div>

      <GlassPanel className="mb-6 p-5">
        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
          <Search className="h-4 w-4 text-[#E6D38A]" />
          <input
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Enter Demo Reference (e.g. RV-DEMO-XXXX-XXXX)..."
            className="min-w-[220px] flex-1 rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2 text-sm text-white outline-none focus:border-[#E6D38A]"
          />
          <Button type="submit" variant="champagne">
            Verify Demo Booking
          </Button>
        </form>
      </GlassPanel>

      {loading ? (
        <GlassPanel className="p-8 text-center text-sm text-stone-400">
          Verifying simulated booking record...
        </GlassPanel>
      ) : error || !booking ? (
        <GlassPanel className="space-y-4 p-8 text-center">
          <XCircle className="mx-auto h-8 w-8 text-rose-400" />
          <p className="text-sm text-stone-300">
            {error ?? 'Enter or scan a Demo Ticket QR code to verify its simulated status.'}
          </p>
        </GlassPanel>
      ) : (
        <GlassPanel variant="emerald" className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {booking.status === 'CONFIRMED' ? (
                <ShieldCheck className="h-6 w-6 text-emerald-300" />
              ) : (
                <CheckCircle2 className="h-6 w-6 text-[#E6D38A]" />
              )}
              <div>
                <p className="text-[11px] font-semibold tracking-widest uppercase text-[#E6D38A]">
                  Verified Simulated Record
                </p>
                <h2 className="font-mono text-xl font-bold text-white">
                  {booking.bookingReference ?? booking.pnr}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  booking.status === 'CONFIRMED'
                    ? 'emerald'
                    : booking.status === 'FAILED' || booking.status === 'CANCELLED'
                      ? 'danger'
                      : 'champagne'
                }
              >
                Booking: {booking.status}
              </Badge>
              {latestPayment && (
                <Badge tone="champagne">Payment: {latestPayment.status}</Badge>
              )}
            </div>
          </div>

          <div className="grid gap-4 border-t border-white/15 pt-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[10px] uppercase text-stone-400">Passenger</p>
              <p className="font-semibold text-white">
                {booking.passengers.map((p) => p.fullName).join(', ')}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-stone-400">Demo Train</p>
              <p className="font-semibold text-white">
                #{booking.trainNumber} · {booking.trainName}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-stone-400">Journey</p>
              <p className="font-semibold text-white">
                {booking.originCode} → {booking.destinationCode} ({booking.departureDate})
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-stone-400">Coach / Class</p>
              <p className="font-semibold text-white">
                {booking.coachNumber} · {booking.className} ({booking.classCode})
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-stone-400">Simulated Berth</p>
              <p className="font-mono font-bold text-emerald-300">
                {booking.berthCodes.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-stone-400">Demo Fare</p>
              <p className="font-mono font-bold text-[#E6D38A]">
                {formatInr(booking.fare.totalFareInr)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-white/15 pt-4">
            <Link to={`/ticket/${encodeURIComponent(booking.bookingReference ?? booking.pnr)}`}>
              <Button variant="champagne" size="sm">
                View Full Demo Ticket →
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="glass" size="sm">
                Open My Trips
              </Button>
            </Link>
          </div>
        </GlassPanel>
      )}
    </PageShell>
  );
}
