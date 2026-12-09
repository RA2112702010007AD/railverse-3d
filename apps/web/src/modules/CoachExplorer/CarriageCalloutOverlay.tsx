import { formatInr } from '@railverse/shared';
import { useBookingStore } from '../../store/useBookingStore';

export function CarriageCalloutOverlay() {
  const train = useBookingStore((s) => s.train);
  const hoveredClass = useBookingStore((s) => s.hoveredClass);
  const selectedClass = useBookingStore((s) => s.selectedClass);
  const enterClassSeatPicker = useBookingStore((s) => s.enterClassSeatPicker);

  if (!train) return null;

  const activeCode = hoveredClass ?? selectedClass;
  const idx = train.coaches.findIndex((c) => c.classCode === activeCode);
  const activeCoach = train.coaches[idx >= 0 ? idx : 0];
  if (!activeCoach) return null;

  const total = train.coaches.length;
  const leftPercent =
    total <= 1
      ? 50
      : 18 + (Math.max(0, idx) / (total - 1)) * 64;

  const isLightCard = activeCoach.classCode === 'CC';

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      <div
        style={{ left: `${leftPercent}%` }}
        onClick={() => enterClassSeatPicker(activeCoach.classCode)}
        className={`pointer-events-auto absolute top-[24%] w-68 -translate-x-1/2 cursor-pointer rounded-2xl border p-4 shadow-2xl backdrop-blur-xl transition-all duration-300 ${
          isLightCard
            ? 'border-white/75 bg-stone-100/90 text-stone-900'
            : activeCoach.classCode === 'EC' || activeCoach.classCode === '2A'
              ? 'rv-glass-emerald text-white'
              : 'rv-glass-champagne text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-semibold tracking-[0.16em] uppercase opacity-75">
            COACH {activeCoach.coachNumber} · {activeCoach.classCode}
          </p>
          {activeCoach.isIllustrativeLayout && (
            <span className="rounded-full border border-current/25 px-2 py-0.5 text-[9px] font-semibold uppercase opacity-80">
              Illustrative
            </span>
          )}
        </div>
        <h3 className="mt-0.5 text-2xl font-bold tracking-tight">
          {activeCoach.className}
        </h3>
        <p className="mt-0.5 text-xs font-medium opacity-90">
          {formatInr(activeCoach.fareInr)} {activeCoach.fareUnitLabel}
        </p>
        <ul className="mt-2.5 space-y-0.5 text-[11px] opacity-80">
          <li>• {activeCoach.layoutLabel}</li>
          <li>• {activeCoach.perkLabel}</li>
        </ul>
      </div>
    </div>
  );
}
