import { CheckCircle2, Eye, Grid, Sparkles } from 'lucide-react';
import { COACH_TIER_THEMES, formatInr } from '@railverse/shared';
import { useNavigate } from 'react-router-dom';
import { useBookingStore } from '../../store/useBookingStore';
import { useCameraStore } from '../../store/useCameraStore';

export function FloatingTicketCard() {
  const navigate = useNavigate();
  const phase = useBookingStore((s) => s.phase);
  const train = useBookingStore((s) => s.train);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const activeBooking = useBookingStore((s) => s.activeBooking);
  const isSubmitting = useBookingStore((s) => s.isSubmitting);
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);
  const setPhase = useBookingStore((s) => s.setPhase);
  const enterClassSeatPicker = useBookingStore((s) => s.enterClassSeatPicker);
  const submitAndConfirmBooking = useBookingStore((s) => s.submitAndConfirmBooking);
  const transitionTo = useCameraStore((s) => s.transitionTo);

  const coach = getActiveCoach();
  if (!train || !coach || !selectedBerth) return null;

  const theme = COACH_TIER_THEMES[coach.classCode];
  const isRoyal = coach.classCode === '1A';
  const isConfirmed = phase === 'confirmed' && activeBooking !== null;

  const nextClass =
    coach.classCode === 'CC'
      ? { code: 'EC' as const, label: 'Executive Anubhuti' }
      : coach.classCode === 'EC'
        ? { code: '1A' as const, label: 'Maharaja Suite' }
        : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-4">
      <div
        className={`ticket-notch-mask w-full max-w-[690px] overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-xl transition-all ${
          isRoyal
            ? 'border-amber-200/30 bg-stone-950/88 text-stone-100'
            : 'border-white/60 bg-stone-100/90 text-stone-900'
        }`}
      >
        {/* Top Row: Thumbnail | Ticket Metadata | Stub */}
        <div className="grid grid-cols-1 md:grid-cols-10">
          {/* Left Thumbnail + Center Details */}
          <div className="flex gap-4 p-5 md:col-span-7">
            <div className="hidden h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-amber-300/60 bg-gradient-to-br from-amber-200 via-orange-300 to-rose-400 p-2 sm:flex sm:flex-col sm:justify-between">
              <span className="text-[9px] font-bold tracking-widest uppercase text-stone-900/80">
                {train.originCode} → {train.destinationCode}
              </span>
              <span className="text-[10px] font-semibold text-stone-900">
                {coach.coachNumber} · {selectedBerth.code}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold tracking-[0.18em] uppercase opacity-70">
                  {train.name}
                </p>
                {isConfirmed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    DEMO CONFIRMED · {activeBooking.bookingReference ?? activeBooking.pnr}
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight">{coach.className}</h2>
                <span className="rounded-full border border-current/25 px-2 py-0.5 text-[10px] font-semibold uppercase">
                  {selectedBerth.position}
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {isConfirmed ? 'Simulated Berth Assigned' : '3D Preference'}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-x-4 gap-y-2 text-xs">
                <div>
                  <p className="text-[9px] uppercase opacity-60">Journey</p>
                  <p className="truncate font-semibold">{train.journeyName}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase opacity-60">Departs</p>
                  <p className="font-semibold">{train.departureDate}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase opacity-60">Boarding</p>
                  <p className="font-semibold">
                    {train.departureTime} · {train.boardingPlatform}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase opacity-60">
                    {isRoyal ? 'Guests' : 'From'}
                  </p>
                  <p className="truncate font-semibold">
                    {isRoyal ? '2 · all meals' : train.originName}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase opacity-60">Carriage</p>
                  <p className="font-semibold">{coach.coachNumber}</p>
                </div>
                <div>
                  <p className="text-[9px] uppercase opacity-60">
                    {isConfirmed ? 'Allocated (Demo)' : `Pref · ${theme.unitNoun}`}
                  </p>
                  <p className="font-semibold">
                    {isConfirmed ? activeBooking.berthCodes.join(', ') : selectedBerth.code}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Perforated Stub */}
          <div
            className={`flex flex-col justify-between border-t border-dashed border-current/25 p-5 md:col-span-3 md:border-t-0 md:border-l ${
              coach.classCode === 'EC' ? 'bg-emerald-800 text-white' : ''
            }`}
          >
            <div>
              <p className="text-[10px] font-semibold tracking-widest uppercase opacity-75">
                {isConfirmed ? 'SIMULATED BERTH' : `PREF · ${theme.unitNoun.toUpperCase()}`}
              </p>
              <p className="mt-0.5 text-4xl font-extrabold tracking-tight">
                {isConfirmed ? activeBooking.berthCodes.join(', ') : selectedBerth.code}
              </p>
            </div>

            {/* Stylized Barcode */}
            <div className="my-3 flex h-8 items-stretch gap-0.5 opacity-80">
              {[3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2].map((w, idx) => (
                <div
                  key={idx}
                  style={{ width: `${w * 3}px` }}
                  className="bg-current"
                />
              ))}
            </div>

            <p className="text-xs font-semibold">
              {formatInr(coach.fareInr)} {coach.fareUnitLabel}
            </p>
          </div>
        </div>

        {/* Train Livery Stripe Band + Demo Validity Disclaimer */}
        <div className="bg-amber-500/15 px-5 py-1 text-center text-[10px] font-bold tracking-widest uppercase text-amber-600 dark:text-[#E6D38A]">
          DEMO TICKET — NOT VALID FOR TRAVEL
        </div>
        <div className="h-2.5 w-full bg-gradient-to-r from-amber-300 via-amber-200 to-indigo-400 opacity-90" />

        {/* Integrated Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          {!isConfirmed ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void submitAndConfirmBooking()}
              style={{ backgroundColor: theme.ctaBg, color: theme.ctaText }}
              className="rounded-full px-3.5 py-1.5 text-[11px] font-semibold shadow transition hover:scale-[1.02] disabled:opacity-60"
            >
              {isSubmitting
                ? 'Confirming PNR...'
                : `Book ${theme.unitNoun} ${selectedBerth.code} · ${formatInr(coach.fareInr)}`}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate(`/ticket/${encodeURIComponent(activeBooking.bookingReference ?? activeBooking.pnr)}`)}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View Demo Ticket ({activeBooking.bookingReference ?? activeBooking.pnr})
            </button>
          )}

          <button
            type="button"
            onClick={() => setPhase('interior')}
            className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-[11px] font-medium transition hover:bg-black/10"
          >
            <Eye className="h-3.5 w-3.5" />
            View from my {theme.unitNoun}
          </button>

          <button
            type="button"
            onClick={() => {
              setPhase('seatPicker');
              transitionTo('CUTAWAY_CAMERA', 'Returning to Coach Cutaway');
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-3 py-1.5 text-[11px] font-medium transition hover:bg-black/10"
          >
            <Grid className="h-3.5 w-3.5" />
            Choose another {theme.unitNoun}
          </button>

          {nextClass && !isConfirmed && (
            <button
              type="button"
              onClick={() => enterClassSeatPicker(nextClass.code)}
              className="rounded-full bg-[#146C56] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#19846A]"
            >
              Want more? {nextClass.label} →
            </button>
          )}

          {!isConfirmed && (
            <button
              type="button"
              onClick={() => navigate('/booking/passengers')}
              className="rounded-full border border-current/20 px-3 py-1.5 text-[11px] font-medium transition hover:bg-black/10"
            >
              Passengers
            </button>
          )}

          {isConfirmed && (
            <button
              type="button"
              onClick={() => {
                setPhase('departure');
                transitionTo('LANDING_CAMERA', 'Aerial Departure View');
              }}
              className="rounded-full bg-amber-300 px-4 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-200"
            >
              Watch Departure →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
