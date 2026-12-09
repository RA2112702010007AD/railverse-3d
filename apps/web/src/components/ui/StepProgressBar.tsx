const STEPS = [
  { key: 'passengers', label: 'Passenger Details' },
  { key: 'review', label: 'Booking Summary' },
  { key: 'payment', label: 'Payment' },
  { key: 'ticket', label: 'Digital Ticket' },
] as const;

export function StepProgressBar({
  activeStep,
}: {
  activeStep: (typeof STEPS)[number]['key'];
}) {
  const activeIdx = STEPS.findIndex((s) => s.key === activeStep);

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {STEPS.map((step, idx) => {
        const done = idx < activeIdx;
        const current = idx === activeIdx;
        return (
          <div key={step.key} className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold ${
                current
                  ? 'bg-[#E6D38A] text-[#090B0E]'
                  : done
                    ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                    : 'border border-white/10 bg-white/5 text-stone-400'
              }`}
            >
              <span className="font-mono text-[10px]">0{idx + 1}</span>
              {step.label}
            </span>
            {idx < STEPS.length - 1 && (
              <span className="hidden h-px w-4 bg-white/15 sm:inline-block" />
            )}
          </div>
        );
      })}
    </div>
  );
}
