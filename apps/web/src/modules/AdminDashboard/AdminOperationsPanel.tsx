import { useCallback, useEffect, useState } from 'react';
import {
  formatInr,
  type AdminUserSummaryDTO,
  type AuditLogDTO,
  type BookingDTO,
  type PaginatedResult,
  type PaymentIntentDTO,
} from '@railverse/shared';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

export type OpsSubTab =
  | 'inventory'
  | 'bookings'
  | 'cancellations'
  | 'payments'
  | 'users'
  | 'audit';

export function AdminOperationsPanel({
  mode,
  onMutated,
}: {
  mode: OpsSubTab;
  onMutated: () => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [inventory, setInventory] = useState<
    PaginatedResult<{
      trainNumber: string;
      trainName: string;
      coachNumber: string;
      classCode: string;
      className: string;
      fareInr: number;
      totalUnits: number;
      availableUnits: number;
      reservedOrUnavailableUnits: number;
    }> | null
  >(null);
  const [bookings, setBookings] = useState<PaginatedResult<BookingDTO> | null>(null);
  const [cancellations, setCancellations] = useState<PaginatedResult<BookingDTO> | null>(null);
  const [payments, setPayments] = useState<PaginatedResult<PaymentIntentDTO> | null>(null);
  const [users, setUsers] = useState<PaginatedResult<AdminUserSummaryDTO> | null>(null);
  const [auditLogs, setAuditLogs] = useState<PaginatedResult<AuditLogDTO> | null>(null);

  const load = useCallback(async () => {
    if (mode === 'inventory') {
      setInventory(
        await railwayApi.getAdminInventory({
          classCode: statusFilter !== 'ALL' ? statusFilter : undefined,
          page,
          limit: 6,
        })
      );
    } else if (mode === 'bookings') {
      setBookings(
        await railwayApi.getAdminBookings({ search, status: statusFilter, page, limit: 6 })
      );
    } else if (mode === 'cancellations') {
      setCancellations(await railwayApi.getAdminCancellations({ search, page, limit: 6 }));
    } else if (mode === 'payments') {
      setPayments(
        await railwayApi.getAdminPayments({ search, status: statusFilter, page, limit: 6 })
      );
    } else if (mode === 'users') {
      setUsers(await railwayApi.getAdminUsers({ search, role: statusFilter, page, limit: 6 }));
    } else if (mode === 'audit') {
      setAuditLogs(
        await railwayApi.getAdminAuditLogs({ search, action: statusFilter, page, limit: 8 })
      );
    }
  }, [mode, search, statusFilter, page]);

  useEffect(() => {
    setPage(1);
    setStatusFilter('ALL');
    setSearch('');
  }, [mode]);

  useEffect(() => {
    void load().catch(() => {});
  }, [load]);

  const handleAdjustCoachFare = async (trainNumber: string, coachNumber: string, fareInr: number) => {
    await railwayApi.updateAdminCoach(trainNumber, coachNumber, { fareInr: fareInr + 50 });
    await load();
    onMutated();
  };

  const handleToggleUserActive = async (u: AdminUserSummaryDTO) => {
    await railwayApi.updateAdminUser(u.id, { isActive: !u.isActive });
    await load();
    onMutated();
  };

  const activeTotalPages =
    mode === 'inventory'
      ? inventory?.totalPages ?? 1
      : mode === 'bookings'
        ? bookings?.totalPages ?? 1
        : mode === 'cancellations'
          ? cancellations?.totalPages ?? 1
          : mode === 'payments'
            ? payments?.totalPages ?? 1
            : mode === 'users'
              ? users?.totalPages ?? 1
              : auditLogs?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      {/* Shared Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder={`Search ${mode}...`}
          className="min-w-[210px] rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white"
        >
          <option value="ALL">All Filter</option>
          {mode === 'inventory' &&
            ['1A', '2A', '3A', 'SL', 'CC', 'EC'].map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          {mode === 'bookings' &&
            ['INITIATED', 'PENDING_PAYMENT', 'CONFIRMED', 'FAILED', 'CANCELLED', 'REFUNDED'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          {mode === 'payments' &&
            ['INITIATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUND_REQUESTED', 'REFUNDED'].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              )
            )}
          {mode === 'users' && (
            <>
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </>
          )}
        </select>
      </div>

      {/* Mode Tables */}
      {mode === 'inventory' &&
        inventory?.items.map((row) => (
          <GlassPanel
            key={`${row.trainNumber}-${row.coachNumber}`}
            className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs"
          >
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="champagne">{row.classCode}</Badge>
                <span className="font-mono font-bold text-white">
                  #{row.trainNumber} · Coach {row.coachNumber}
                </span>
                <span className="text-stone-400">{row.className}</span>
              </div>
              <p className="mt-1 text-stone-300">
                Available Berths: <strong className="text-emerald-300">{row.availableUnits}</strong> /{' '}
                {row.totalUnits} · Demo Fare:{' '}
                <strong className="text-[#E6D38A]">{formatInr(row.fareInr)}</strong>
              </p>
            </div>
            <Button
              size="sm"
              variant="glass"
              onClick={() => void handleAdjustCoachFare(row.trainNumber, row.coachNumber, row.fareInr)}
            >
              +₹50 Demo Fare
            </Button>
          </GlassPanel>
        ))}

      {mode === 'bookings' &&
        bookings?.items.map((b) => (
          <GlassPanel key={b.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone={b.status === 'CONFIRMED' ? 'emerald' : b.status === 'FAILED' ? 'danger' : 'champagne'}>
                  {b.status}
                </Badge>
                <span className="font-mono text-[#E6D38A]">{b.bookingReference}</span>
              </div>
              <p className="mt-1 font-semibold text-white">
                #{b.trainNumber} · {b.coachNumber} ({b.berthCodes.join(', ')}) —{' '}
                {b.passengers.map((p) => p.fullName).join(', ')}
              </p>
            </div>
            <span className="font-mono font-bold text-white">{formatInr(b.fare.totalFareInr)}</span>
          </GlassPanel>
        ))}

      {mode === 'cancellations' &&
        cancellations?.items.map((c) => (
          <GlassPanel key={c.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
            <div>
              <Badge tone="danger">{c.status}</Badge>{' '}
              <span className="ml-2 font-mono text-white">{c.bookingReference}</span>
              <p className="mt-1 text-stone-300">
                #{c.trainNumber} · {c.coachNumber} ({c.berthCodes.join(', ')})
              </p>
            </div>
            <span className="font-mono text-[#E6D38A]">{formatInr(c.fare.totalFareInr)}</span>
          </GlassPanel>
        ))}

      {mode === 'payments' &&
        payments?.items.map((p) => (
          <GlassPanel key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone={p.status === 'SUCCEEDED' ? 'emerald' : p.status === 'FAILED' ? 'danger' : 'champagne'}>
                  {p.status}
                </Badge>
                <span className="font-mono text-stone-200">{p.providerRef}</span>
                <span className="text-stone-400">({p.method})</span>
              </div>
              <p className="mt-1 text-stone-400">Booking ID: {p.bookingId}</p>
            </div>
            <span className="font-mono font-bold text-[#E6D38A]">{formatInr(p.amountInr)}</span>
          </GlassPanel>
        ))}

      {mode === 'users' &&
        users?.items.map((u) => (
          <GlassPanel key={u.id} className="flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone={u.role === 'ADMIN' ? 'champagne' : 'emerald'}>{u.role}</Badge>
                <Badge tone={u.isActive ? 'emerald' : 'danger'}>
                  {u.isActive ? 'ACTIVE' : 'SUSPENDED'}
                </Badge>
                <span className="font-semibold text-white">{u.fullName}</span>
              </div>
              <p className="mt-1 text-stone-400">
                {u.email} · Phone: {u.maskedPhone ?? 'N/A'} · Bookings: {u.bookingCount}
              </p>
            </div>
            {u.role !== 'ADMIN' && (
              <Button
                size="sm"
                variant={u.isActive ? 'danger' : 'emerald'}
                onClick={() => void handleToggleUserActive(u)}
              >
                {u.isActive ? 'Suspend Account' : 'Reactivate Account'}
              </Button>
            )}
          </GlassPanel>
        ))}

      {mode === 'audit' &&
        auditLogs?.items.map((l) => (
          <GlassPanel key={l.id} className="space-y-1 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="neutral">{l.action}</Badge>
                <span className="font-mono text-[#E6D38A]">
                  {l.entityType}:{l.entityId}
                </span>
              </div>
              <span className="text-[11px] text-stone-400">
                {new Date(l.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-stone-300">
              Actor: {l.actorId ?? 'system'} · Transition: {l.previousState ?? 'INIT'} →{' '}
              {l.nextState ?? 'DONE'}
            </p>
          </GlassPanel>
        ))}

      {activeTotalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-300">
          <span>
            Page {page} of {activeTotalPages}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="glass" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button
              size="sm"
              variant="glass"
              disabled={page >= activeTotalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
