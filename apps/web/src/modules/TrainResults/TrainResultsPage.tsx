import { useEffect, useState } from 'react';
import { Clock, Compass, TrainFront } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { formatInr, type CoachClassCode, type TrainSummaryDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

export function TrainResultsPage() {
  const [params] = useSearchParams();
  const from = params.get('from') ?? 'JU';
  const to = params.get('to') ?? 'JSM';
  const date = params.get('date') ?? '2027-10-14';
  const classCode = (params.get('classCode') as CoachClassCode | null) ?? undefined;

  const [trains, setTrains] = useState<TrainSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void railwayApi
      .searchTrains({ from, to, date, classCode })
      .then(setTrains)
      .finally(() => setLoading(false));
  }, [from, to, date, classCode]);

  return (
    <PageShell
      title={`Available Rakes: ${from} → ${to}`}
      subtitle={`Departure Date: ${date} · Select any train to enter its interactive 3D coach cutaway.`}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Badge tone="champagne">{trains.length} Trains Found</Badge>
          {classCode && <Badge tone="emerald">Filtered: {classCode}</Badge>}
        </div>
        <Link to="/search">
          <Button variant="glass" size="sm">Modify Search</Button>
        </Link>
      </div>

      {loading ? (
        <GlassPanel className="p-8 text-center text-sm text-stone-400">
          Querying railway availability...
        </GlassPanel>
      ) : trains.length === 0 ? (
        <GlassPanel className="p-8 text-center">
          <p className="text-sm text-stone-300">No trains found for {from} → {to}.</p>
          <Link to="/search" className="mt-4 inline-block">
            <Button variant="champagne">Try Jodhpur (JU) → Jaisalmer (JSM)</Button>
          </Link>
        </GlassPanel>
      ) : (
        <div className="space-y-4">
          {trains.map((train) => (
            <GlassPanel
              key={train.id}
              className="flex flex-col justify-between gap-6 p-6 transition hover:border-[#E6D38A]/35 lg:flex-row lg:items-center"
            >
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge tone="champagne">
                    <TrainFront className="h-3 w-3" />#{train.trainNumber}
                  </Badge>
                  <Badge tone="neutral">{train.trainType}</Badge>
                  <span className="text-xs text-stone-400">{train.boardingPlatform}</span>
                </div>

                <h2 className="mt-2.5 text-xl font-bold text-white">{train.name}</h2>
                <p className="text-xs text-stone-400">{train.journeyName}</p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                  <div>
                    <p className="font-mono text-lg font-bold text-white">{train.departureTime}</p>
                    <p className="text-xs text-stone-400">{train.originName} ({train.originCode})</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#E6D38A]">
                    <span className="h-px w-8 bg-white/20" />
                    <Clock className="h-3.5 w-3.5" />
                    <span>{train.durationLabel}</span>
                    <span className="h-px w-8 bg-white/20" />
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold text-white">{train.arrivalTime}</p>
                    <p className="text-xs text-stone-400">{train.destinationName} ({train.destinationCode})</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {train.coaches.map((c) => (
                    <Link
                      key={c.id}
                      to={`/experience/${train.trainNumber}?class=${c.classCode}`}
                      className="rounded-xl border border-white/12 bg-[#090B0E]/75 px-3.5 py-2 transition hover:border-[#E6D38A]/60"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        {c.classCode} · {c.coachNumber}
                      </p>
                      <p className="text-xs font-bold text-white">
                        {formatInr(c.fareInr)}
                        <span className="ml-2 font-normal text-emerald-300">
                          {c.availableUnits} avail
                        </span>
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
                <Link to={`/experience/${train.trainNumber}`}>
                  <Button variant="champagne" size="lg" className="w-full">
                    <Compass className="h-4 w-4" />
                    Explore in 3D →
                  </Button>
                </Link>
              </div>
            </GlassPanel>
          ))}
        </div>
      )}
    </PageShell>
  );
}
