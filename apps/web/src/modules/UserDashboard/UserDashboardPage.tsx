import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Ban,
  Bell,
  CalendarClock,
  CreditCard,
  History,
  LogIn,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  formatInr,
  type BookingDTO,
  type NotificationDTO,
  type PaymentIntentDTO,
  type UserProfileDTO,
} from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';
import { useAuthStore } from '../../store/useAuthStore';
import { UserSettingsPanel } from './UserSettingsPanel';

type UserTab = 'bookings' | 'tickets' | 'cancellations' | 'payments' | 'settings';
type JourneyScope = 'all' | 'upcoming' | 'previous';

export function UserDashboardPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const authLoading = useAuthStore((s) => s.isLoading);
  const authError = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const logout = useAuthStore((s) => s.logout);

  const [tab, setTab] = useState<UserTab>('bookings');
  const [journeyScope, setJourneyScope] = useState<JourneyScope>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pnrLookup, setPnrLookup] = useState('');
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [bookings, setBookings] = useState<BookingDTO[]>([]);
  const [upcomingJourneys, setUpcomingJourneys] = useState<BookingDTO[]>([]);
  const [previousBookings, setPreviousBookings] = useState<BookingDTO[]>([]);
  const [cancellations, setCancellations] = useState<BookingDTO[]>([]);
  const [payments, setPayments] = useState<PaymentIntentDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState('traveler@railverse.in');
  const [passwordInput, setPasswordInput] = useState('Railverse@123');
  const [fullNameInput, setFullNameInput] = useState('');

  const reload = useCallback(async () => {
    if (accessToken && authUser) {
      try {
        const dash = await railwayApi.getUserDashboard();
        setProfile(dash.profile);
        setBookings(dash.bookings);
        setUpcomingJourneys(dash.upcomingJourneys);
        setPreviousBookings(dash.previousBookings);
        setCancellations(dash.cancellations);
        setPayments(dash.payments);
        setNotifications(dash.notifications);
        return;
      } catch {
        // fallback if session stale
      }
    }

    setProfile(null);
    const [guestBookings, guestNotes] = await Promise.all([
      railwayApi.getMyBookings().catch(() => [] as BookingDTO[]),
      railwayApi.getNotifications().catch(() => [] as NotificationDTO[]),
    ]);
    const todayIso = new Date().toISOString().slice(0, 10);
    setBookings(guestBookings);
    setUpcomingJourneys(
      guestBookings.filter(
        (b) =>
          b.departureDate >= todayIso &&
          (b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT' || b.status === 'INITIATED')
      )
    );
    setPreviousBookings(
      guestBookings.filter(
        (b) =>
          b.departureDate < todayIso ||
          b.status === 'CANCELLED' ||
          b.status === 'REFUNDED' ||
          b.status === 'FAILED'
      )
    );
    setCancellations(
      guestBookings.filter((b) => b.status === 'CANCELLED' || b.status === 'REFUNDED')
    );
    setPayments([]);
    setNotifications(guestNotes);
  }, [accessToken, authUser]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCancel = async (bookingId: string) => {
    await railwayApi.cancelBooking(bookingId, 'Cancelled from User Dashboard');
    await reload();
  };

  const handleRefLookup = (e: FormEvent) => {
    e.preventDefault();
    if (pnrLookup.trim().length > 0) {
      navigate(`/ticket/${encodeURIComponent(pnrLookup.trim())}`);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authMode === 'login') {
      await login(emailInput, passwordInput);
    } else {
      await register({
        fullName: fullNameInput,
        email: emailInput,
        password: passwordInput,
      });
    }
  };

  const displayedBookings = useMemo(() => {
    const base =
      journeyScope === 'upcoming'
        ? upcomingJourneys
        : journeyScope === 'previous'
          ? previousBookings
          : bookings;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((b) =>
      `${b.bookingReference} ${b.trainNumber} ${b.trainName} ${b.originCode} ${b.destinationCode}`
        .toLowerCase()
        .includes(q)
    );
  }, [bookings, upcomingJourneys, previousBookings, journeyScope, searchQuery]);

  return (
    <PageShell
      title="My Journeys & Traveler Portal"
      subtitle="Manage your private demo bookings, upcoming trips, digital passes, payments, cancellations, and account settings."
    >
      {/* Account Status & Authentication Bar */}
      <GlassPanel variant="champagne" className="mb-6 p-5">
        {authUser && accessToken ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-white">{profile?.fullName ?? authUser.fullName}</p>
                  <Badge tone="emerald">
                    <ShieldCheck className="h-3 w-3" />
                    Own Records Scoped ({authUser.role})
                  </Badge>
                </div>
                <p className="text-xs text-stone-300">
                  {authUser.email} · {bookings.length} simulated booking(s) · Default Class{' '}
                  {profile?.settings.preferredClass ?? '3A'}
                </p>
              </div>
            </div>
            <Button type="button" variant="glass" size="sm" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <Badge tone="champagne">DEMO TRAVELER ACCOUNT</Badge>
              <h2 className="mt-2 text-base font-bold text-white">
                Sign in to access your private trips & settings
              </h2>
              <p className="mt-1 text-xs text-stone-300">
                Guest showcase bookings appear below. Sign in to manage profile settings, payment
                history, and strictly isolated user records.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleAuthSubmit(e)}
              className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end"
            >
              {authMode === 'register' && (
                <input
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Full Name"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
                />
              )}
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Email"
                required
                className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
              />
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Password"
                required
                className="w-36 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
              />
              <Button type="submit" variant="champagne" size="sm" disabled={authLoading}>
                <LogIn className="h-3.5 w-3.5" />
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </Button>
              <Button
                type="button"
                variant="glass"
                size="sm"
                onClick={() => setAuthMode((m) => (m === 'login' ? 'register' : 'login'))}
              >
                {authMode === 'login' ? 'Register' : 'Back to Login'}
              </Button>
              {authError && <p className="w-full text-right text-xs text-rose-400">{authError}</p>}
            </form>
          </div>
        )}
      </GlassPanel>

      {/* Quick Demo Reference Lookup + Section Tabs */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'bookings' as const, label: `My Bookings (${bookings.length})`, icon: Ticket },
            { id: 'tickets' as const, label: 'Digital Tickets', icon: CalendarClock },
            { id: 'cancellations' as const, label: `Cancellations (${cancellations.length})`, icon: Ban },
            { id: 'payments' as const, label: `Payments (${payments.length})`, icon: CreditCard },
            { id: 'settings' as const, label: 'Profile & Settings', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#E6D38A] text-[#090B0E]'
                    : 'border border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleRefLookup} className="flex items-center gap-2">
          <input
            value={pnrLookup}
            onChange={(e) => setPnrLookup(e.target.value)}
            placeholder="Lookup Demo Ref (RV-DEMO-...)"
            className="w-48 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
          />
          <Button type="submit" variant="glass" size="sm">
            <Search className="h-3.5 w-3.5" />
            Lookup
          </Button>
        </form>
      </div>

      {/* Tab Content */}
      {tab === 'settings' ? (
        <UserSettingsPanel profile={profile} onUpdated={(next) => setProfile(next)} />
      ) : tab === 'payments' ? (
        <div className="space-y-3">
          {payments.length === 0 ? (
            <GlassPanel className="p-6 text-sm text-stone-400">
              {authUser
                ? 'No simulated payment transactions recorded on your account yet.'
                : 'Sign in above to inspect your authenticated payment ledger.'}
            </GlassPanel>
          ) : (
            payments.map((p) => (
              <GlassPanel key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        p.status === 'SUCCEEDED'
                          ? 'emerald'
                          : p.status === 'FAILED'
                            ? 'danger'
                            : 'champagne'
                      }
                    >
                      {p.status}
                    </Badge>
                    <span className="font-mono text-xs text-stone-300">{p.providerRef}</span>
                    <span className="text-[11px] text-stone-400">({p.method})</span>
                  </div>
                  <p className="mt-1 text-[11px] text-stone-400">
                    Booking ID: <span className="font-mono text-stone-200">{p.bookingId}</span> ·{' '}
                    {new Date(p.createdAt).toLocaleString()}
                  </p>
                </div>
                <p className="font-mono text-base font-bold text-[#E6D38A]">
                  {formatInr(p.amountInr)}
                </p>
              </GlassPanel>
            ))
          )}
        </div>
      ) : tab === 'cancellations' ? (
        <div className="space-y-3">
          {cancellations.length === 0 ? (
            <GlassPanel className="p-6 text-sm text-stone-400">
              No cancelled or refunded demo bookings found.
            </GlassPanel>
          ) : (
            cancellations.map((c) => (
              <GlassPanel key={c.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="danger">{c.status}</Badge>
                    <span className="font-mono text-xs text-stone-300">
                      {c.bookingReference ?? c.pnr}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-white">
                    #{c.trainNumber} · {c.trainName} ({c.coachNumber} · {c.berthCodes.join(', ')})
                  </p>
                  <p className="text-xs text-stone-400">
                    {c.originCode} → {c.destinationCode} · {c.departureDate}
                  </p>
                </div>
                <Link to={`/ticket/${encodeURIComponent(c.bookingReference ?? c.pnr)}`}>
                  <Button variant="glass" size="sm">
                    View Record
                  </Button>
                </Link>
              </GlassPanel>
            ))
          )}
        </div>
      ) : tab === 'tickets' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.length === 0 ? (
            <GlassPanel className="p-6 text-sm text-stone-400 md:col-span-2">
              No demo tickets yet. Choose a berth on the{' '}
              <Link to="/experience/14810" className="text-[#E6D38A] underline">
                3D Train Experience
              </Link>{' '}
              to issue one.
            </GlassPanel>
          ) : (
            bookings.map((b) => {
              const ref = b.bookingReference ?? b.pnr;
              return (
                <GlassPanel key={b.id} variant="emerald" className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#E6D38A]">{ref}</span>
                    <Badge tone={b.status === 'CONFIRMED' ? 'emerald' : 'champagne'}>
                      {b.status}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-white">
                    #{b.trainNumber} · {b.trainName}
                  </h3>
                  <p className="text-xs text-stone-200">
                    {b.originName} → {b.destinationName} · {b.departureDate} ({b.boardingTime})
                  </p>
                  <p className="text-xs text-emerald-300">
                    Class {b.classCode} · Coach {b.coachNumber} · Simulated Berth{' '}
                    <strong>{b.berthCodes.join(', ')}</strong>
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Link to={`/ticket/${encodeURIComponent(ref)}`}>
                      <Button variant="champagne" size="sm">
                        Open Digital Ticket
                      </Button>
                    </Link>
                    <Link to={`/verify/${encodeURIComponent(ref)}`}>
                      <Button variant="glass" size="sm">
                        Verify QR
                      </Button>
                    </Link>
                  </div>
                </GlassPanel>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'all' as const, label: `All (${bookings.length})` },
                  { id: 'upcoming' as const, label: `Upcoming (${upcomingJourneys.length})` },
                  { id: 'previous' as const, label: `Previous (${previousBookings.length})` },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setJourneyScope(s.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      journeyScope === s.id
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'bg-white/5 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter bookings..."
                className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
              />
            </div>

            {displayedBookings.length === 0 ? (
              <GlassPanel className="p-6 text-sm text-stone-400">
                No matching journeys found. Explore a coach on the{' '}
                <Link to="/experience/14810" className="text-[#E6D38A] underline">
                  3D Canvas
                </Link>{' '}
                to create a simulated booking.
              </GlassPanel>
            ) : (
              displayedBookings.map((b) => {
                const ref = b.bookingReference ?? b.pnr;
                const isExpanded = expandedBookingId === b.id;
                return (
                  <GlassPanel key={b.id} className="space-y-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge
                            tone={
                              b.status === 'CONFIRMED'
                                ? 'emerald'
                                : b.status === 'CANCELLED' || b.status === 'FAILED'
                                  ? 'danger'
                                  : 'champagne'
                            }
                          >
                            {b.status}
                          </Badge>
                          <span className="font-mono text-xs text-stone-300">{ref}</span>
                        </div>
                        <p className="mt-2 text-base font-bold text-white">
                          #{b.trainNumber} · {b.trainName} ({b.coachNumber} · {b.berthCodes.join(', ')})
                        </p>
                        <p className="text-xs text-stone-400">
                          {b.originName} → {b.destinationName} · {b.departureDate} ·{' '}
                          <span className="text-[#E6D38A]">{formatInr(b.fare.totalFareInr)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="glass"
                          size="sm"
                          onClick={() => setExpandedBookingId(isExpanded ? null : b.id)}
                        >
                          <History className="h-3.5 w-3.5" />
                          {isExpanded ? 'Hide Details' : 'Details'}
                        </Button>
                        <Link to={`/ticket/${encodeURIComponent(ref)}`}>
                          <Button variant="champagne" size="sm">
                            Digital Ticket
                          </Button>
                        </Link>
                        {(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void handleCancel(b.id)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl border border-white/10 bg-black/40 p-4 text-xs text-stone-300">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className="text-[10px] uppercase text-stone-400">Passengers</p>
                            <p className="font-medium text-white">
                              {b.passengers.map((p) => `${p.fullName} (${p.age}/${p.gender})`).join(', ')}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-stone-400">3D Berth Pref</p>
                            <p className="font-mono text-emerald-300">
                              {b.preferredBerthCode ?? 'Auto'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-stone-400">Fare Breakdown</p>
                            <p className="text-[#E6D38A]">
                              Base {formatInr(b.fare.baseFareInr)} + Tax/Fee{' '}
                              {formatInr(b.fare.gstInr + b.fare.convenienceFeeInr)}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] text-amber-200/80">{b.documentNotice}</p>
                      </div>
                    )}
                  </GlassPanel>
                );
              })
            )}
          </section>

          <section className="space-y-3 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-emerald-300" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-300">
                Alerts & Updates
              </h2>
            </div>

            {notifications.length === 0 ? (
              <GlassPanel className="p-4 text-xs text-stone-400">
                No recent notifications.
              </GlassPanel>
            ) : (
              notifications.map((n) => (
                <GlassPanel key={n.id} className="p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{n.channel}</Badge>
                    {n.pnr && <span className="font-mono text-[10px] text-[#E6D38A]">{n.pnr}</span>}
                  </div>
                  <p className="mt-2 font-semibold text-white">{n.title}</p>
                  <p className="mt-1 text-stone-400">{n.message}</p>
                </GlassPanel>
              ))
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}
