import { COACH_TIER_THEMES } from '@railverse/shared';
import { useBookingStore } from '../../store/useBookingStore';

export function ClassIntroOverlay() {
  const getActiveCoach = useBookingStore((s) => s.getActiveCoach);
  const coach = getActiveCoach();
  if (!coach) return null;

  const theme = COACH_TIER_THEMES[coach.classCode];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
      <div className="rounded-3xl bg-white/15 px-12 py-6 text-center backdrop-blur-md">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/90">
          COACH {coach.coachNumber} · {theme.code}
        </p>
        <h2 className="mt-1 text-4xl font-bold tracking-tight text-white drop-shadow-md">
          {coach.className}
        </h2>
        <p className="mt-1 text-xs font-medium text-white/85">
          {coach.displaySubtitle}
        </p>
        {coach.isIllustrativeLayout && (
          <p className="mt-2 text-[10px] tracking-wider uppercase text-amber-200/90">
            {coach.layoutSourceLabel}
          </p>
        )}
      </div>
    </div>
  );
}
