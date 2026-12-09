import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CreditCard,
  Database,
  FileSearch,
  Lock,
  Server,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
} from 'lucide-react';
import { formatInr, type AdminOverviewDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';
import { useAuthStore } from '../../store/useAuthStore';
import { AdminOperationsPanel } from './AdminOperationsPanel';
import { AdminTrainsCatalogPanel } from './AdminTrainsCatalogPanel';

type AdminTab =
  | 'overview'
  | 'catalog'
  | 'inventory'
  | 'bookings'
  | 'cancellations'
  | 'payments'
  | 'users'
  | 'audit';

export function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const authError = useAuthStore((s) => s.error);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [adminEmail, setAdminEmail] = useState('admin@railverse.in');
  const [adminPass, setAdminPass] = useState('Admin@1234');

  const [health, setHealth] = useState<{
    database: string;
    providers: { railway: string; payment: string };
  } | null>(null);
  const [overview, setOverview] = useState<AdminOverviewDTO | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!accessToken || user?.role !== 'ADMIN') return;
    setOverviewError(null);
    try {
      const data = await railwayApi.getAdminOverview();
      setOverview(data);
    } catch (err) {
      setOverviewError(
        err instanceof Error ? err.message : 'Unable to fetch protected admin metrics'
      );
    }
  }, [accessToken, user?.role]);

  useEffect(() => {
    void railwayApi.getHealth().then(setHealth).catch(() => {});
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await login(adminEmail, adminPass);
  };

  return (
    <PageShell
      title="Operations & Administration Cockpit"
      subtitle="Protected RBAC management for demo trains, stations, schedules, classes, coaches, berths, bookings, payments, users, and audit trails."
    >
      {/* Prominent Demo Operational Analytics Disclaimer */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-amber-500/12 px-4 py-3 text-xs text-amber-100">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#E6D38A]" />
          <span>
            <strong>SIMULATED DEMO OPERATIONAL DATA:</strong> Metrics, revenue, trains, and berth
            inventories are sandboxed simulation statistics — not live Indian Railways / IRCTC
            data.
          </span>
        </div>
        <Badge tone="champagne">Server-Side RBAC Protected</Badge>
      </div>

      {/* System Infrastructure Row */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <GlassPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400">Railway Provider</span>
            <TrainFront className="h-4 w-4 text-[#E6D38A]" />
          </div>
          <p className="mt-1.5 text-base font-bold text-[#E6D38A]">
            {health?.providers.railway ?? 'Checking...'}
          </p>
        </GlassPanel>

        <GlassPanel variant="emerald" className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-200/80">Payment Sandbox</span>
            <Activity className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-1.5 text-base font-bold text-white">
            {health?.providers.payment ?? 'Checking...'}
          </p>
        </GlassPanel>

        <GlassPanel className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400">PostgreSQL / Prisma</span>
            <Database className="h-4 w-4 text-sky-300" />
          </div>
          <p className="mt-1.5 text-base font-bold text-white">
            {health?.database ?? 'Checking...'}
          </p>
        </GlassPanel>
      </div>

      {!accessToken || user?.role !== 'ADMIN' ? (
        <GlassPanel className="space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge tone="champagne">
                <Lock className="h-3 w-3" />
                PROTECTED ADMIN AREA · RBAC REQUIRED
              </Badge>
              <h2 className="mt-2 text-lg font-bold text-white">
                {user?.role === 'USER'
                  ? `Access Denied for role '${user.role}' — Admin credentials required`
                  : 'Authenticate as Operations Admin'}
              </h2>
              <p className="mt-1 text-xs text-stone-400">
                All <code>/api/v1/admin/*</code> routes enforce signed JWT verification and{' '}
                <code>role === ADMIN</code> on the backend. Seeded admin:{' '}
                <code>admin@railverse.in</code>.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleLoginSubmit(e)}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-xs text-white"
              />
              <input
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                className="w-32 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-xs text-white"
              />
              <Button type="submit" variant="champagne" size="sm">
                Sign in as Demo Admin
              </Button>
            </form>
          </div>
          {authError && <p className="text-xs text-rose-400">{authError}</p>}
        </GlassPanel>
      ) : (
        <div className="space-y-6">
          {/* Active Admin Session Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge tone="emerald">
              <Server className="h-3 w-3" />
              Verified JWT Admin: {user.email}
            </Badge>
            <Button variant="glass" size="sm" onClick={logout}>
              Sign Out
            </Button>
          </div>

          {overviewError && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
              {overviewError}
            </p>
          )}

          {/* Admin Section Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'overview' as const, label: 'Overview & Analytics', icon: BarChart3 },
              { id: 'catalog' as const, label: 'Trains, Stations & Schedules', icon: TrainFront },
              { id: 'inventory' as const, label: 'Classes, Coaches & Berths', icon: ShieldCheck },
              { id: 'bookings' as const, label: 'Bookings', icon: Ticket },
              { id: 'cancellations' as const, label: 'Cancellations', icon: AlertTriangle },
              { id: 'payments' as const, label: 'Payments', icon: CreditCard },
              { id: 'users' as const, label: 'Users', icon: Users },
              { id: 'audit' as const, label: 'Audit Logs', icon: FileSearch },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                    tab === item.id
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

          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <GlassPanel className="p-5">
                  <p className="text-xs text-stone-400">Total Demo Bookings</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    {overview.totalDemoBookings}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-300">
                    {overview.confirmedBookings} confirmed · {overview.statusBreakdown.REFUNDED}{' '}
                    refunded
                  </p>
                </GlassPanel>

                <GlassPanel variant="champagne" className="p-5">
                  <p className="text-xs text-stone-300">Total Demo Revenue</p>
                  <p className="mt-1 font-mono text-3xl font-extrabold text-[#E6D38A]">
                    {formatInr(overview.totalDemoRevenueInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">Simulated confirmed fares only</p>
                </GlassPanel>

                <GlassPanel variant="emerald" className="p-5">
                  <p className="text-xs text-stone-200">Demo Trains & Stations</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    {overview.activeDemoTrains} Active
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-200">
                    {overview.deactivatedDemoTrains} deactivated · {overview.totalStations} stations
                  </p>
                </GlassPanel>

                <GlassPanel className="p-5">
                  <p className="text-xs text-stone-400">Registered Users</p>
                  <p className="mt-1 text-3xl font-extrabold text-white">
                    {overview.registeredUsers}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-400">
                    {overview.statusBreakdown.FAILED} failed / expired holds
                  </p>
                </GlassPanel>
              </div>

              {/* Class Inventory Analytics */}
              <GlassPanel className="p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-stone-200">
                  Simulated Class & Berth Inventory Utilization
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {overview.classInventory.map((c) => {
                    const pct =
                      c.totalUnits > 0
                        ? Math.round((c.allocatedUnits / c.totalUnits) * 100)
                        : 0;
                    return (
                      <div
                        key={c.classCode}
                        className="rounded-xl border border-white/10 bg-black/35 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#E6D38A]">Class {c.classCode}</span>
                          <span className="text-stone-400">{c.coachesCount} coach(es)</span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-stone-300">
                          {c.availableUnits} available / {c.totalUnits} total ({pct}% allocated)
                        </p>
                      </div>
                    );
                  })}
                </div>
              </GlassPanel>
            </div>
          )}

          {tab === 'catalog' && (
            <AdminTrainsCatalogPanel onMutated={() => void loadOverview()} />
          )}

          {(tab === 'inventory' ||
            tab === 'bookings' ||
            tab === 'cancellations' ||
            tab === 'payments' ||
            tab === 'users' ||
            tab === 'audit') && (
            <AdminOperationsPanel mode={tab} onMutated={() => void loadOverview()} />
          )}
        </div>
      )}
    </PageShell>
  );
}
