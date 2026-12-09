import { COACH_TIER_THEMES, formatInr } from '@railverse/shared';
import { ArrowRight, CheckCircle2, Compass, Eye, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useBookingStore } from '../../store/useBookingStore';
import { useCameraStore } from '../../store/useCameraStore';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  AVAILABLE: { label: 'AVAILABLE', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' },
  SELECTED: { label: 'SELECTED', cls: 'bg-emerald-500 text-stone-950 border-emerald-300' },
  DEMO_RESERVED: { label: 'DEMO RESERVED', cls: 'bg-amber-900/50 text-amber-200 border-amber-500/35' },
  UNAVAILABLE: { label: 'UNAVAILABLE', cls: 'bg-stone-800 text-stone-400 border-stone-600' },
};

export function SeatTooltipOverlay() {
  const navigate = useNavigate();
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);
  const hoveredBerth = useBookingStore((s) => s.hoveredBerth);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const isBerthFocused = useBookingStore((s) => s.isBerthFocused);
  const selectBerthPreference = useBookingStore((s) => s.selectBerthPreference);
  const clearBerthFocus = useBookingStore((s) => s.clearBerthFocus);
  const exploreSelectedBerthInside = useBookingStore((s) => s.exploreSelectedBerthInside);
  const setPhase = useBookingStore((s) => s.setPhase);
  const transitionTo = useCameraStore((s) => s.transitionTo);

  const coach = getActiveCoach();
  const activeBerth = isBerthFocused ? selectedBerth : (hoveredBerth ?? selectedBerth);
  if (!coach || !activeBerth) return null;

  const theme = COACH_TIER_THEMES[coach.classCode];
  const isSelected = selectedBerth?.id === activeBerth.id && isBerthFocused;
  const effectiveStatus = isSelected ? 'SELECTED' : activeBerth.status;
  const badge = STATUS_BADGE[effectiveStatus] ?? STATUS_BADGE.AVAILABLE!;
  const quickChoices = coach.berths.filter((b) => b.status === 'AVAILABLE').slice(0, 7);

  // Floating Selection Card shown when a berth preference is actively selected (BERTH_CAMERA)
  if (isBerthFocused && selectedBerth) {
    return (
      <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
        <div className="rv-glass w-full max-w-xl rounded-3xl border border-emerald-400/40 p-5 shadow-2xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-emerald-300 border border-emerald-400/40">
                <CheckCircle2 className="h-3 w-3" />
                Selected Berth Preference
              </span>
              <div className="mt-2 flex items-baseline gap-3">
                <h3 className="font-mono text-3xl font-extrabold text-emerald-300">
                  {selectedBerth.code}
                </h3>
                <span className="text-sm font-semibold text-white">
                  Coach {coach.coachNumber} · {coach.className} ({coach.classCode})
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-300">
                Berth Type: <strong className="text-white">{selectedBerth.position}</strong> · Illustrative Fare:{' '}
                <strong className="text-[#E6D38A]">{formatInr(selectedBerth.fareInr)}</strong>
              </p>
            </div>
          </div>

          <p className="mt-3 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-[11px] leading-relaxed text-stone-300">
            This 3D selection captures your <strong className="text-emerald-300">{selectedBerth.position}</strong> berth
            preference. The backend allocates a separate simulated berth at booking — not a live Indian Railways reservation.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exploreSelectedBerthInside()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#146C56] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#19846A]"
            >
              <Eye className="h-3.5 w-3.5" />
              Explore inside
            </button>

            <button
              type="button"
              onClick={() => clearBerthFocus()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-white/15"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Change berth preference
            </button>

            <button
              type="button"
              onClick={() => {
                setPhase('overview');
                transitionTo('TRAIN_OVERVIEW_CAMERA', 'Returning to Coaches');
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-medium text-stone-200 transition hover:bg-white/15"
            >
              <Compass className="h-3.5 w-3.5" />
              Return to coaches
            </button>

            <button
              type="button"
              onClick={() => navigate('/booking/passengers')}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#E6D38A] px-4 py-2 text-xs font-semibold text-[#090B0E] transition hover:bg-[#EFE0A5]"
            >
              Continue booking
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Cutaway Hover Tooltip + Legend + Quick Pick
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-[21%] z-20 flex justify-center px-4 sm:top-[24%]">
        <div className="rv-glass min-w-[215px] rounded-2xl border border-white/20 px-4 py-3 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-semibold tracking-[0.14em] uppercase text-stone-300">
              COACH {coach.coachNumber} · {activeBerth.position}
            </p>
            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${badge.cls}`}>
              {badge.label}
            </span>
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold leading-none text-emerald-300">
            {activeBerth.code}
          </p>
          <p className="mt-1 text-[11px] text-stone-300">
            {coach.className} · {formatInr(activeBerth.fareInr)} (Preference)
          </p>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-5 z-30 flex flex-col items-center gap-2.5 px-4">
        {/* 4-State Legend + Quick Pick */}
        <div className="rv-glass flex max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-2 text-[10px] text-stone-300 sm:rounded-full">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#245882]" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" /> Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#6E4E46]" /> Demo Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#26292E]" /> Unavailable
          </span>

          <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />

          <div className="flex items-center gap-1 overflow-x-auto">
            {quickChoices.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => selectBerthPreference(b)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-mono transition ${
                  selectedBerth?.id === b.id
                    ? 'bg-emerald-500 font-bold text-stone-950'
                    : 'text-stone-200 hover:bg-white/15'
                }`}
              >
                {b.code}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPhase('overview');
              transitionTo('TRAIN_OVERVIEW_CAMERA', 'Returning to Coaches');
            }}
            className="rounded-full border border-white/25 bg-[#090B0E]/65 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-xl transition hover:bg-[#090B0E]/85"
          >
            ← Return to coaches
          </button>

          <button
            type="button"
            disabled={activeBerth.status !== 'AVAILABLE'}
            onClick={() => selectBerthPreference(activeBerth)}
            className="rounded-full bg-emerald-500 px-6 py-2.5 text-xs font-bold text-stone-950 ring-2 ring-emerald-300/40 shadow-2xl transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Select {theme.unitNoun} {activeBerth.code} (Preference) →
          </button>
        </div>
      </div>
    </>
  );
}
