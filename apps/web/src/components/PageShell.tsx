import type { ReactNode } from 'react';
import { AppNavbar } from './ui/AppNavbar';
import { Footer } from './ui/Footer';

export function PageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#090B0E] text-stone-100">
      <AppNavbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-7 border-b border-white/10 pb-5">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#E6D38A]">
            RAILVERSE 3D
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 max-w-2xl text-sm text-stone-400">{subtitle}</p>
          )}
        </div>

        {children}
      </main>

      <Footer />
    </div>
  );
}
