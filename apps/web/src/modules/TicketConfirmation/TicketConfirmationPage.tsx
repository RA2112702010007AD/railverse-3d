import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  Printer,
  RotateCcw,
  ShieldCheck,
  TrainFront,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { formatInr, type BookingDTO, type PaymentIntentDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { StepProgressBar } from '../../components/ui/StepProgressBar';
import { railwayApi } from '../../services/railwayApi';
import { DemoQrCode } from './DemoQrCode';
import { downloadDemoTicketPdf } from './ticketPdf';

export function TicketConfirmationPage() {
  const { pnr } = useParams();
  const [booking, setBooking] = useState<BookingDTO | null>(null);
  const [payments, setPayments] = useState<PaymentIntentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [refundBusy, setRefundBusy] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const loadTicket = async (ref: string) => {
    setLoading(true);
    try {
      const found = await railwayApi.getBookingByPnr(ref);
      setBooking(found);
      try {
        const payList = await railwayApi.getBookingPayments(found.id);
        setPayments(payList);
      } catch {
        setPayments([]);
      }
    } catch {
      setBooking(null);
      setPayments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!pnr) return;
    void loadTicket(pnr);
  }, [pnr]);

  const bookingRef = booking?.bookingReference ?? booking?.pnr ?? pnr ?? '';
  const latestPayment = payments[payments.length - 1] ?? null;

  const handleCopyRef = async () => {
    if (!bookingRef) return;
    try {
      await navigator.clipboard?.writeText(bookingRef);
    } catch {
      // Clipboard API may be unavailable in restricted headless environments
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadPdf = () => {
    if (!booking) return;
    const filename = downloadDemoTicketPdf(booking);
    setPdfNotice(`Downloaded ${filename}`);
    window.setTimeout(() => setPdfNotice(null), 2500);
  };

  const handleSandboxRefund = async () => {
    if (!booking) return;
    setRefundBusy(true);
    try {
      if (latestPayment && latestPayment.status === 'SUCCEEDED') {
        await railwayApi.completePaymentRefund(latestPayment.id, 'Customer requested sandbox refund');
      } else {
        await railwayApi.cancelBooking(booking.id, 'Customer requested demo cancellation');
      }
      await loadTicket(bookingRef);
    } finally {
      setRefundBusy(false);
    }
  };

  return (
    <PageShell
      title={`Digital Demo Ticket · ${bookingRef}`}
      subtitle="RAILVERSE 3D simulated boarding pass — structured summary with QR verification."
    >
      <div className="print:hidden">
        <StepProgressBar activeStep="ticket" />
      </div>

      {/* Prominent Top Banner: Always visible & included on print */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-[#090B0E] to-emerald-500/15 px-4 py-3 text-xs font-bold tracking-wider uppercase text-[#F4E7B2]">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#E6D38A]" />
          <span>DEMO TICKET — NOT VALID FOR TRAVEL</span>
        </div>
        <span className="rounded-full border border-[#E6D38A]/45 bg-[#E6D38A]/15 px-2.5 py-0.5 text-[10px] text-[#E6D38A]">
          RAILVERSE 3D SANDBOX
        </span>
      </div>

      {loading ? (
        <GlassPanel className="p-8 text-center text-sm text-stone-400">
          Loading simulated boarding pass...
        </GlassPanel>
      ) : !booking ? (
        <GlassPanel className="space-y-4 p-8 text-center">
          <p className="text-sm text-stone-300">
            No demo ticket found for reference <span className="font-mono">{pnr}</span>.
          </p>
          <Link to="/experience/14810" className="inline-block">
            <Button variant="champagne">Explore 3D Train →</Button>
          </Link>
        </GlassPanel>
      ) : (
        <div className="space-y-6">
          {/* Dark Background Digital Ticket Card */}
          <GlassPanel className="ticket-notch-mask overflow-hidden border border-[#E6D38A]/35 bg-[#090B0E] p-0 shadow-2xl">
            {/* Ticket Header Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-[#146C56]/40 via-[#0F171A] to-[#090B0E] px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6D38A]/45 bg-[#E6D38A]/15 text-[#E6D38A]">
                  <TrainFront className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold tracking-[0.22em] uppercase text-[#E6D38A]">
                    RAILVERSE 3D
                  </p>
                  <p className="text-[11px] font-semibold tracking-wider uppercase text-emerald-300">
                    DEMO TICKET · SIMULATED PASS
                  </p>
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
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Status: {booking.status}
                </Badge>
                {latestPayment && (
                  <Badge tone="champagne">Payment: {latestPayment.status}</Badge>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-12">
              {/* Main Structured Boarding Info */}
              <div className="space-y-5 p-6 md:col-span-8">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#E6D38A]">
                      Demo Train #{booking.trainNumber} · {booking.trainName}
                    </p>
                    <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                      {booking.className} ({booking.classCode})
                    </h2>
                  </div>

                  <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-2 text-right">
                    <p className="text-[10px] uppercase tracking-wider text-emerald-300">
                      Demo Booking Reference
                    </p>
                    <p className="font-mono text-sm font-bold text-white">{bookingRef}</p>
                  </div>
                </div>

                {/* Source -> Destination Visual Bar */}
                <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-stone-400">
                      Source Station
                    </p>
                    <p className="mt-0.5 text-base font-bold text-white">
                      {booking.originName} ({booking.originCode})
                    </p>
                  </div>

                  <div className="flex flex-col justify-center sm:items-center">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#E6D38A]">
                      Journey Date · Time
                    </span>
                    <span className="mt-0.5 font-mono text-sm font-semibold text-emerald-300">
                      {booking.departureDate} · {booking.boardingTime}
                    </span>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[10px] uppercase tracking-wider text-stone-400">
                      Destination Station
                    </p>
                    <p className="mt-0.5 text-base font-bold text-white">
                      {booking.destinationName} ({booking.destinationCode})
                    </p>
                  </div>
                </div>

                {/* Structured Details Grid */}
                <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] uppercase text-stone-400">Passenger Name</p>
                    <p className="mt-0.5 font-semibold text-white">
                      {booking.passengers.map((p) => p.fullName).join(', ') || 'Guest Traveler'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-stone-400">Class</p>
                    <p className="mt-0.5 font-semibold text-white">
                      {booking.className} ({booking.classCode})
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-stone-400">Coach Number</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#E6D38A]">
                      {booking.coachNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase text-stone-400">Simulated Berth</p>
                    <p className="mt-0.5 font-mono font-bold text-emerald-300">
                      {booking.berthCodes.join(', ')}
                    </p>
                  </div>
                </div>

                {/* Demo Fare Summary */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6D38A]/25 bg-[#E6D38A]/8 px-4 py-3 text-xs">
                  <div className="flex flex-wrap gap-4 text-stone-300">
                    <span>Base: {formatInr(booking.fare.baseFareInr)}</span>
                    <span>Catering: {formatInr(booking.fare.cateringChargeInr)}</span>
                    <span>
                      GST + Fee: {formatInr(booking.fare.gstInr + booking.fare.convenienceFeeInr)}
                    </span>
                  </div>
                  <div className="font-mono text-sm font-extrabold text-[#E6D38A]">
                    Demo Fare: {formatInr(booking.fare.totalFareInr)}
                  </div>
                </div>
              </div>

              {/* Right Stub with Scannable Demo Verification QR */}
              <div className="flex flex-col items-center justify-between gap-4 border-t border-dashed border-white/25 bg-gradient-to-b from-[#146C56]/30 to-[#090B0E] p-6 md:col-span-4 md:border-t-0 md:border-l">
                <div className="w-full text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-300">
                    SIMULATED BERTH / UNIT
                  </p>
                  <p className="mt-1 font-mono text-4xl font-extrabold text-[#E6D38A]">
                    {booking.berthCodes.join(', ')}
                  </p>
                  {booking.preferredBerthCode && (
                    <p className="mt-1 text-[11px] text-emerald-300">
                      3D Preference: {booking.preferredBerthCode}
                    </p>
                  )}
                </div>

                <DemoQrCode bookingReference={bookingRef} size={118} />

                <div className="w-full space-y-1 text-center">
                  <p className="font-mono text-[11px] text-stone-300">{bookingRef}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    DEMO TICKET — NOT VALID FOR TRAVEL
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 bg-black/50 px-6 py-2.5 text-[11px] text-stone-300">
              {booking.allocationNote} · {booking.documentNotice}
            </div>
            <div className="h-2.5 w-full bg-gradient-to-r from-[#E6D38A] via-[#146C56] to-[#E6D38A]" />
          </GlassPanel>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Button type="button" variant="champagne" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4" />
              Download PDF
            </Button>

            <Button type="button" variant="glass" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print ticket
            </Button>

            <Button type="button" variant="glass" onClick={() => void handleCopyRef()}>
              {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied Booking Reference' : 'Copy booking reference'}
            </Button>

            <Link to={`/verify/${encodeURIComponent(bookingRef)}`}>
              <Button type="button" variant="emerald">
                <ShieldCheck className="h-4 w-4" />
                Verify demo booking
              </Button>
            </Link>

            {booking.status === 'CONFIRMED' && (
              <Button
                type="button"
                variant="danger"
                disabled={refundBusy}
                onClick={() => void handleSandboxRefund()}
              >
                <RotateCcw className="h-4 w-4" />
                {refundBusy ? 'Refunding...' : 'Test Sandbox Refund'}
              </Button>
            )}

            <Link to={`/experience/${booking.trainNumber}`} className="sm:ml-auto">
              <Button type="button" variant="glass">
                <Compass className="h-4 w-4" />
                Inspect Train in 3D
              </Button>
            </Link>
          </div>

          {pdfNotice && (
            <p className="text-xs font-medium text-emerald-300 print:hidden">{pdfNotice}</p>
          )}
        </div>
      )}
    </PageShell>
  );
}
