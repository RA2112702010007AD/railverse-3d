import { useEffect, useRef, useState } from 'react';
import { COACH_TIER_THEMES, formatInr } from '@railverse/shared';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Move,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useBookingStore } from '../../store/useBookingStore';
import { useCameraStore } from '../../store/useCameraStore';

/**
 * Floating Action Panel rendered while exploring inside a passenger coach (`INTERIOR_CAMERA` / `CABIN_CAMERA`).
 * Preserves selected coach, berth, class, and preference seamlessly into the booking workflow.
 */
export function InteriorExploreHud() {
  const navigate = useNavigate();
  const [isContinuing, setIsContinuing] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navTimerRef = useRef<number | null>(null);

  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const passengers = useBookingStore((s) => s.passengers);
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);
  const setPhase = useBookingStore((s) => s.setPhase);
  const setPassengers = useBookingStore((s) => s.setPassengers);

  const cameraState = useCameraStore((s) => s.cameraState);
  const transitionTo = useCameraStore((s) => s.transitionTo);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const coach = getActiveCoach();
  if (!coach || !selectedBerth) return null;

  const theme = COACH_TIER_THEMES[coach.classCode];
  const isCabinView = cameraState === 'CABIN_CAMERA';

  const handleContinueBooking = () => {
    if (isContinuing) return;
    setPassengers(
      passengers.map((p, idx) =>
        idx === 0 ? { ...p, berthPreference: selectedBerth.position } : p
      )
    );
    setIsContinuing(true);
    navTimerRef.current = window.setTimeout(() => {
      navigate('/booking/passengers');
    }, 220);
  };

  const handleReturnToOverview = () => {
    setPhase('overview');
    transitionTo('TRAIN_OVERVIEW_CAMERA', 'Returning to Train Overview');
  };

  return (
    <div className="fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3 sm:bottom-6 sm:px-4">
      {/* Moving Landscape & Gesture Prompt */}
      <div className="pointer-events-none inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[#090B0E]/65 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] uppercase text-stone-200 backdrop-blur-md">
        <Move className="h-3 w-3 shrink-0 text-emerald-300" />
        <span>Drag or swipe to look · Moving view</span>
      </div>

      {/* Responsive Floating Action Panel */}
      <div
        className={`rv-glass w-full max-w-2xl rounded-2xl border border-white/15 shadow-2xl transition-all duration-200 sm:rounded-3xl ${
          isContinuing ? 'scale-[0.98] opacity-0' : 'scale-100 opacity-100'
        } ${isCollapsed ? 'p-2.5 sm:p-3' : 'p-3.5 sm:p-5'}`}
      >
        {/* Top Row: Collapse Toggle & Camera View Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-emerald-300">
              Inside Coach {coach.coachNumber} · Preference Saved
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                transitionTo(
                  isCabinView ? 'INTERIOR_CAMERA' : 'CABIN_CAMERA',
                  isCabinView ? 'Switching to Window View' : 'Inspecting Compartment'
                )
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#E6D38A]/40 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-[#E6D38A] transition hover:bg-black/75"
            >
              <Eye className="h-3 w-3" />
              {isCabinView ? 'Window View' : 'Compartment View'}
            </button>

            <button
              type="button"
              onClick={() => setIsCollapsed((v) => !v)}
              aria-label={isCollapsed ? 'Expand booking panel' : 'Collapse booking panel'}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/8 px-2 py-1 text-[11px] text-stone-300 transition hover:bg-white/15"
            >
              {isCollapsed ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Summary Grid: Selected Coach, Berth, Travel Class, Preference */}
        {!isCollapsed && (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-black/35 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Selected coach
              </p>
              <p className="mt-0.5 text-sm font-semibold text-white">
                Coach {coach.coachNumber}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-300/90">
                Selected berth
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
                {selectedBerth.code}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Travel class
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white">
                {coach.className} ({coach.classCode})
              </p>
            </div>

            <div className="rounded-xl border border-[#E6D38A]/30 bg-[#E6D38A]/10 px-3 py-2">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#E6D38A]/90">
                Berth preference
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#F4E7B2]">
                {selectedBerth.position} · {formatInr(selectedBerth.fareInr)}
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReturnToOverview}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-medium text-stone-100 transition hover:bg-white/15"
          >
            <Compass className="h-3.5 w-3.5" />
            Return to train overview
          </button>

          {!isCollapsed && (
            <>
              <button
                type="button"
                onClick={() => {
                  setPhase('seatPicker');
                  transitionTo('CUTAWAY_CAMERA', 'Returning to Coach Cutaway');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3 py-2 text-xs font-medium text-stone-200 transition hover:bg-white/15"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Change {theme.unitNoun}
              </button>

              <button
                type="button"
                onClick={() => setPhase('ticket')}
                className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3 py-2 text-xs font-medium text-stone-200 transition hover:bg-white/15 sm:inline-flex"
              >
                <Ticket className="h-3.5 w-3.5" />
                View demo ticket
              </button>
            </>
          )}

          <button
            type="button"
            disabled={isContinuing}
            onClick={handleContinueBooking}
            className="ml-auto inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#E6D38A] px-5 py-2 text-xs font-semibold text-[#090B0E] shadow-xl transition hover:bg-[#EFE0A5] sm:w-auto"
          >
            <span>{isContinuing ? 'Opening Passenger Form...' : 'Continue booking'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
