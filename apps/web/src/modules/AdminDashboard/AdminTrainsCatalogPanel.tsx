import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  MapPin,
  Plus,
  Power,
  TrainFront,
} from 'lucide-react';
import type {
  CoachClassCode,
  PaginatedResult,
  RouteStopDTO,
  StationDTO,
  TrainSummaryDTO,
} from '@railverse/shared';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

const ALL_CLASSES: CoachClassCode[] = ['SL', '3A', '2A', '1A', 'CC', 'EC'];

export function AdminTrainsCatalogPanel({ onMutated }: { onMutated: () => void }) {
  const [subTab, setSubTab] = useState<'trains' | 'stations' | 'schedules'>('trains');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [trainsPage, setTrainsPage] = useState<PaginatedResult<TrainSummaryDTO> | null>(null);
  const [stationsPage, setStationsPage] = useState<PaginatedResult<StationDTO> | null>(null);
  const [schedules, setSchedules] = useState<
    Array<{
      trainNumber: string;
      trainName: string;
      departureTime: string;
      arrivalTime: string;
      departureDate: string;
      platform: string;
      isActive: boolean;
      stops: RouteStopDTO[];
    }>
  >([]);

  const [showCreateTrain, setShowCreateTrain] = useState(false);
  const [newTrainNum, setNewTrainNum] = useState('19201');
  const [newTrainName, setNewTrainName] = useState('Surya Nagri Demo Express');
  const [newJourneyName, setNewJourneyName] = useState('Jaipur to Mumbai Corridor');
  const [newOrigin, setNewOrigin] = useState('JP');
  const [newDest, setNewDest] = useState('MMCT');
  const [newDepTime, setNewDepTime] = useState('19:30');
  const [newArrTime, setNewArrTime] = useState('09:15');
  const [newClasses, setNewClasses] = useState<CoachClassCode[]>(['SL', '3A', '2A']);

  const [editingTrain, setEditingTrain] = useState<TrainSummaryDTO | null>(null);
  const [editName, setEditName] = useState('');
  const [editDepTime, setEditDepTime] = useState('');
  const [editPlatform, setEditPlatform] = useState('');

  const [newStnCode, setNewStnCode] = useState('');
  const [newStnName, setNewStnName] = useState('');
  const [newStnCity, setNewStnCity] = useState('');
  const [newStnState, setNewStnState] = useState('Rajasthan');
  const [newStnZone, setNewStnZone] = useState('NWR');

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [tr, st, sc] = await Promise.all([
        railwayApi.getAdminTrains({ search, status: statusFilter, page, limit: 5 }),
        railwayApi.getAdminStations({ search, page: 1, limit: 15 }),
        railwayApi.getAdminSchedules(),
      ]);
      setTrainsPage(tr);
      setStationsPage(st);
      setSchedules(sc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed loading catalog');
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateTrain = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await railwayApi.createAdminTrain({
        trainNumber: newTrainNum,
        name: newTrainName,
        journeyName: newJourneyName,
        originCode: newOrigin,
        destinationCode: newDest,
        departureTime: newDepTime,
        arrivalTime: newArrTime,
        departureDate: '2027-10-14',
        durationLabel: '13h 45m',
        boardingPlatform: 'PF 02',
        trainType: 'Demo LHB Express',
        coachClasses: newClasses,
        baseFareScale: 1,
      });
      setShowCreateTrain(false);
      setNotice(`Created demo train #${newTrainNum}`);
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed creating train');
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTrain) return;
    setError(null);
    try {
      await railwayApi.updateAdminTrain(editingTrain.trainNumber, {
        name: editName,
        departureTime: editDepTime,
        boardingPlatform: editPlatform,
      });
      setEditingTrain(null);
      setNotice(`Updated demo train #${editingTrain.trainNumber}`);
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed updating train');
    }
  };

  const handleToggleActive = async (train: TrainSummaryDTO) => {
    const nextActive = train.isActive === false;
    await railwayApi.updateAdminTrain(train.trainNumber, { isActive: nextActive });
    setNotice(
      `Demo train #${train.trainNumber} ${nextActive ? 'reactivated' : 'deactivated'}`
    );
    await loadData();
    onMutated();
  };

  const handleCreateStation = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await railwayApi.createAdminStation({
        code: newStnCode,
        name: newStnName,
        city: newStnCity,
        state: newStnState,
        zone: newStnZone,
        platforms: 4,
      });
      setNewStnCode('');
      setNewStnName('');
      setNewStnCity('');
      setNotice(`Added demo station ${newStnCode.toUpperCase()}`);
      await loadData();
      onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed adding station');
    }
  };

  const handleAdvanceStopHalt = async (trainNumber: string, stops: RouteStopDTO[]) => {
    const updated = stops.map((s) =>
      s.sequence === 1 ? { ...s, platform: s.platform === '1' ? '2' : '1' } : s
    );
    await railwayApi.updateAdminSchedule(trainNumber, updated);
    setNotice(`Updated schedule platform for #${trainNumber}`);
    await loadData();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'trains' as const, label: 'Demo Trains', icon: TrainFront },
            { id: 'stations' as const, label: 'Stations', icon: MapPin },
            { id: 'schedules' as const, label: 'Demo Schedules', icon: CalendarClock },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubTab(s.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === s.id
                    ? 'bg-[#E6D38A] text-[#090B0E]'
                    : 'border border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search trains or stations..."
            className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-xs text-white outline-none focus:border-[#E6D38A]"
          />
          {subTab === 'trains' && (
            <>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'all' | 'active' | 'inactive');
                  setPage(1);
                }}
                className="rounded-xl border border-white/15 bg-[#090B0E] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Deactivated Only</option>
              </select>
              <Button
                type="button"
                variant="champagne"
                size="sm"
                onClick={() => setShowCreateTrain((v) => !v)}
              >
                <Plus className="h-3.5 w-3.5" />
                New Demo Train
              </Button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {notice}
        </p>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {subTab === 'trains' && (
        <div className="space-y-4">
          {showCreateTrain && (
            <GlassPanel variant="champagne" className="p-5">
              <h3 className="text-sm font-bold text-white">Create Demo Train Record</h3>
              <form
                onSubmit={(e) => void handleCreateTrain(e)}
                className="mt-3 grid gap-3 text-xs sm:grid-cols-4"
              >
                <input
                  value={newTrainNum}
                  onChange={(e) => setNewTrainNum(e.target.value)}
                  placeholder="Train No (5 digits)"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={newTrainName}
                  onChange={(e) => setNewTrainName(e.target.value)}
                  placeholder="Demo Train Name"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value.toUpperCase())}
                  placeholder="Origin Code (e.g. JP)"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={newDest}
                  onChange={(e) => setNewDest(e.target.value.toUpperCase())}
                  placeholder="Dest Code (e.g. MMCT)"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={newJourneyName}
                  onChange={(e) => setNewJourneyName(e.target.value)}
                  placeholder="Journey Label"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white sm:col-span-2"
                />
                <input
                  value={newDepTime}
                  onChange={(e) => setNewDepTime(e.target.value)}
                  placeholder="Dep HH:MM"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={newArrTime}
                  onChange={(e) => setNewArrTime(e.target.value)}
                  placeholder="Arr HH:MM"
                  required
                  className="rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
                  <span className="text-stone-300">Classes:</span>
                  {ALL_CLASSES.map((c) => (
                    <label key={c} className="inline-flex items-center gap-1 text-stone-200">
                      <input
                        type="checkbox"
                        checked={newClasses.includes(c)}
                        onChange={() =>
                          setNewClasses((prev) =>
                            prev.includes(c)
                              ? prev.length > 1
                                ? prev.filter((x) => x !== c)
                                : prev
                              : [...prev, c]
                          )
                        }
                      />
                      {c}
                    </label>
                  ))}
                </div>
                <Button type="submit" variant="emerald" size="sm">
                  Create Train
                </Button>
              </form>
            </GlassPanel>
          )}

          {editingTrain && (
            <GlassPanel variant="emerald" className="p-5">
              <h3 className="text-sm font-bold text-white">
                Edit Demo Train #{editingTrain.trainNumber}
              </h3>
              <form
                onSubmit={(e) => void handleSaveEdit(e)}
                className="mt-3 flex flex-wrap items-center gap-3 text-xs"
              >
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={editDepTime}
                  onChange={(e) => setEditDepTime(e.target.value)}
                  placeholder="Departure HH:MM"
                  className="w-28 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <input
                  value={editPlatform}
                  onChange={(e) => setEditPlatform(e.target.value)}
                  placeholder="Platform"
                  className="w-24 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-2 text-white"
                />
                <Button type="submit" variant="champagne" size="sm">
                  Save Changes
                </Button>
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={() => setEditingTrain(null)}
                >
                  Cancel
                </Button>
              </form>
            </GlassPanel>
          )}

          {trainsPage?.items.map((t) => {
            const isAct = t.isActive !== false;
            return (
              <GlassPanel key={t.trainNumber} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#E6D38A]">
                      #{t.trainNumber}
                    </span>
                    <Badge tone={isAct ? 'emerald' : 'danger'}>
                      {isAct ? 'ACTIVE DEMO' : 'DEACTIVATED'}
                    </Badge>
                    <span className="text-xs text-stone-400">
                      {t.originCode} → {t.destinationCode} ({t.departureTime}–{t.arrivalTime})
                    </span>
                  </div>
                  <p className="mt-1 text-base font-bold text-white">{t.name}</p>
                  <p className="text-xs text-stone-400">
                    {t.coaches.length} coach(es): {t.coaches.map((c) => c.classCode).join(', ')} ·{' '}
                    {t.boardingPlatform}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    onClick={() => {
                      setEditingTrain(t);
                      setEditName(t.name);
                      setEditDepTime(t.departureTime);
                      setEditPlatform(t.boardingPlatform);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Update
                  </Button>
                  <Button
                    type="button"
                    variant={isAct ? 'danger' : 'emerald'}
                    size="sm"
                    onClick={() => void handleToggleActive(t)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {isAct ? 'Deactivate' : 'Reactivate'}
                  </Button>
                </div>
              </GlassPanel>
            );
          })}

          {trainsPage && trainsPage.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-stone-300">
              <span>
                Page {trainsPage.page} of {trainsPage.totalPages} ({trainsPage.total} demo trains)
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="glass"
                  disabled={trainsPage.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="glass"
                  disabled={trainsPage.page >= trainsPage.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'stations' && (
        <div className="space-y-4">
          <GlassPanel className="p-4">
            <form
              onSubmit={(e) => void handleCreateStation(e)}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <input
                value={newStnCode}
                onChange={(e) => setNewStnCode(e.target.value)}
                placeholder="Code (e.g. ADI)"
                required
                className="w-28 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-white"
              />
              <input
                value={newStnName}
                onChange={(e) => setNewStnName(e.target.value)}
                placeholder="Station Name"
                required
                className="flex-1 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-white"
              />
              <input
                value={newStnCity}
                onChange={(e) => setNewStnCity(e.target.value)}
                placeholder="City"
                required
                className="w-32 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-white"
              />
              <input
                value={newStnState}
                onChange={(e) => setNewStnState(e.target.value)}
                placeholder="State"
                required
                className="w-28 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-white"
              />
              <input
                value={newStnZone}
                onChange={(e) => setNewStnZone(e.target.value)}
                placeholder="Zone"
                required
                className="w-20 rounded-xl border border-white/15 bg-[#090B0E] px-3 py-1.5 text-white"
              />
              <Button type="submit" variant="champagne" size="sm">
                Add Station
              </Button>
            </form>
          </GlassPanel>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stationsPage?.items.map((st) => (
              <GlassPanel key={st.code} className="p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#E6D38A]">{st.code}</span>
                  <Badge tone="neutral">{st.zone}</Badge>
                </div>
                <p className="mt-1 font-semibold text-white">{st.name}</p>
                <p className="text-stone-400">
                  {st.city}, {st.state} · {st.platforms} platforms
                </p>
              </GlassPanel>
            ))}
          </div>
        </div>
      )}

      {subTab === 'schedules' && (
        <div className="space-y-3">
          {schedules.map((sc) => (
            <GlassPanel key={sc.trainNumber} className="space-y-2 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-[#E6D38A]">#{sc.trainNumber}</span>{' '}
                  <span className="font-semibold text-white">{sc.trainName}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="glass"
                  onClick={() => void handleAdvanceStopHalt(sc.trainNumber, sc.stops)}
                >
                  Toggle Origin Platform
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {sc.stops.map((stop) => (
                  <div key={stop.sequence} className="rounded-lg border border-white/10 bg-black/30 p-2.5">
                    <p className="font-semibold text-white">
                      {stop.sequence}. {stop.stationName} ({stop.stationCode})
                    </p>
                    <p className="text-stone-400">
                      Arr {stop.arrivalTime ?? 'Origin'} · Dep {stop.departureTime ?? 'Term'} · PF{' '}
                      {stop.platform}
                    </p>
                  </div>
                ))}
              </div>
            </GlassPanel>
          ))}
        </div>
      )}
    </div>
  );
}
