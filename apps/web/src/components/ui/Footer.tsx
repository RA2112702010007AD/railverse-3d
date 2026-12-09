import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#090B0E] px-6 py-12 text-stone-400">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <Compass className="h-4 w-4 text-[#E6D38A]" />
            <span className="text-xs font-extrabold tracking-[0.2em] uppercase">
              RAILVERSE 3D
            </span>
          </div>
          <p className="mt-1.5 text-xs text-stone-400">
            Your journey, brought to life. Spatial Indian Railway booking built on real-metre LHB 3D rakes.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <Link to="/experience/12490" className="hover:text-[#E6D38A]">3D Showcase</Link>
          <Link to="/search" className="hover:text-[#E6D38A]">Search Routes</Link>
          <Link to="/trains?from=JU&to=JSM&date=2027-10-14" className="hover:text-[#E6D38A]">Thar Corridor</Link>
          <Link to="/dashboard" className="hover:text-[#E6D38A]">My Trips & PNR</Link>
          <Link to="/admin" className="hover:text-[#E6D38A]">Operations</Link>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-6 text-[11px] text-stone-500">
        <span>© 2026 RAILVERSE 3D · Indian Broad Gauge (1,676 mm) Concept</span>
        <span>DemoRailwayProvider · MockPaymentProvider · API v1</span>
      </div>
    </footer>
  );
}
