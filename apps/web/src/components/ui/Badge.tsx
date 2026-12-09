import type { ReactNode } from 'react';

type BadgeTone = 'champagne' | 'emerald' | 'sunset' | 'ice' | 'neutral' | 'danger';

const TONE_CLASS: Record<BadgeTone, string> = {
  champagne: 'border-[#E6D38A]/35 bg-[#E6D38A]/15 text-[#F4E7B2]',
  emerald: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  sunset: 'border-orange-400/35 bg-orange-500/15 text-orange-200',
  ice: 'border-sky-300/35 bg-sky-400/15 text-sky-200',
  neutral: 'border-white/15 bg-white/8 text-stone-300',
  danger: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${TONE_CLASS[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
