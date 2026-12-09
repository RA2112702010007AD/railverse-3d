import { COACH_TIER_THEMES, formatInr } from '@railverse/shared';
import { useBookingStore } from '../../store/useBookingStore';

export function ClassSelectionDock() {
  const train = useBookingStore((s) => s.train);
  const hoveredClass = useBookingStore((s) => s.hoveredClass);
  const selectedClass = useBookingStore((s) => s.selectedClass);
  const selectClass = useBookingStore((s) => s.selectClass);
  const setHoveredClass = useBookingStore((s) => s.setHoveredClass);
  const enterClassSeatPicker = useBookingStore((s) => s.enterClassSeatPicker);

  if (!train) return null;

  const activeCode = hoveredClass ?? selectedClass;
  const activeCoach =
    train.coaches.find((c) => c.classCode === activeCode) ?? train.coaches[0];
  const theme = COACH_TIER_THEMES[activeCode];

  return (
    <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-3xl border border-white/25 bg-black/55 px-4 py-2.5 shadow-2xl backdrop-blur-xl sm:rounded-full">
        <div className="pr-3">
          <p className="text-sm font-semibold text-white">Choose your class</p>
          <p className="text-[11px] text-white/70">
            {train.journeyName} · {train.durationLabel}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {train.coaches.map((coach) => {
            const isSelected = activeCode === coach.classCode;
            const dotColor = COACH_TIER_THEMES[coach.classCode].accentHex;
            return (
              <button
                key={coach.id}
                type="button"
                onMouseEnter={() => setHoveredClass(coach.classCode)}
                onMouseLeave={() => setHoveredClass(null)}
                onClick={() => selectClass(coach.classCode)}
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition ${
                  isSelected
                    ? 'bg-white/25 font-semibold text-white ring-1 ring-white/40'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: dotColor }}
                />
                <span>{coach.className}</span>
                <span className="tabular-nums text-white/75">
                  {formatInr(coach.fareInr)}
                </span>
              </button>
            );
          })}
        </div>

        {activeCoach && (
          <button
            type="button"
            onClick={() => enterClassSeatPicker(activeCoach.classCode)}
            style={{ backgroundColor: theme.ctaBg, color: theme.ctaText }}
            className="ml-1 rounded-full px-4 py-2 text-xs font-semibold shadow-md transition hover:scale-[1.02]"
          >
            Choose {activeCoach.className} →
          </button>
        )}
      </div>
    </div>
  );
}
