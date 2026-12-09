import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'champagne' | 'emerald' | 'glass' | 'ghost' | 'danger';

const BTN_VARIANT: Record<ButtonVariant, string> = {
  champagne:
    'bg-[#E6D38A] text-[#090B0E] hover:bg-[#EFE0A5] shadow-[0_8px_24px_rgba(230,211,138,0.28)]',
  emerald:
    'bg-[#146C56] text-white hover:bg-[#19846A] border border-emerald-400/25 shadow-[0_8px_24px_rgba(20,108,86,0.35)]',
  glass:
    'border border-white/20 bg-white/8 text-white backdrop-blur-md hover:bg-white/15',
  ghost: 'text-stone-300 hover:bg-white/10 hover:text-white',
  danger: 'bg-rose-600/85 text-white hover:bg-rose-500',
};

export function Button({
  variant = 'champagne',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}) {
  const sizeClass =
    size === 'sm'
      ? 'px-3.5 py-1.5 text-xs'
      : size === 'lg'
        ? 'px-6 py-3 text-sm'
        : 'px-4 py-2 text-xs';

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${BTN_VARIANT[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
