import { Compass, Menu, Search, ShieldCheck, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export function AppNavbar({ overlay = false }: { overlay?: boolean }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/experience/12490', label: '3D Experience' },
    { to: '/search', label: 'Search', icon: Search },
    { to: '/dashboard', label: 'My Trips', icon: Ticket },
    { to: '/admin', label: 'Admin', icon: ShieldCheck },
  ];

  return (
    <header
      className={
        overlay
          ? 'pointer-events-none fixed inset-x-0 top-0 z-40 px-4 py-4 sm:px-6'
          : 'sticky top-0 z-40 border-b border-white/10 bg-[#090B0E]/85 backdrop-blur-xl'
      }
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between ${
          overlay
            ? 'pointer-events-auto rounded-full border border-white/15 bg-[#090B0E]/65 px-4 py-2.5 shadow-2xl backdrop-blur-xl'
            : 'px-4 py-3.5 sm:px-6'
        }`}
      >
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#E6D38A] via-[#E67E45] to-[#146C56] text-[#090B0E] shadow-lg">
            <Compass className="h-4 w-4" />
          </span>
          <div>
            <span className="block text-xs font-extrabold tracking-[0.2em] uppercase text-white">
              RAILVERSE 3D
            </span>
            <span className="hidden text-[10px] text-stone-400 sm:block">
              Your journey, brought to life.
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#E6D38A] text-[#090B0E] font-semibold'
                    : 'text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          aria-label="Toggle navigation"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-full border border-white/15 p-2 text-stone-200 hover:bg-white/10 md:hidden"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-7xl rounded-2xl border border-white/15 bg-[#111419]/95 p-3 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-200 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
