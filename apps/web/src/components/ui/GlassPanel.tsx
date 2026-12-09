import type { HTMLAttributes, ReactNode } from 'react';

type GlassVariant = 'midnight' | 'emerald' | 'champagne' | 'light';

const VARIANT_CLASS: Record<GlassVariant, string> = {
  midnight: 'rv-glass text-stone-100',
  emerald: 'rv-glass-emerald text-white',
  champagne: 'rv-glass-champagne text-stone-100',
  light: 'bg-stone-100/90 backdrop-blur-xl border border-white/75 text-stone-900 shadow-2xl',
};

export function GlassPanel({
  variant = 'midnight',
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  variant?: GlassVariant;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-2xl ${VARIANT_CLASS[variant]} ${className}`} {...rest}>
      {children}
    </div>
  );
}
