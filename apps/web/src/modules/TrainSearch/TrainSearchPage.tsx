import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeftRight, Calendar, MapPin, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { CoachClassCode, StationDTO } from '@railverse/shared';
import { PageShell } from '../../components/PageShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';

const POPULAR_CORRIDORS = [
  { from: 'JU', to: 'JSM', label: 'Jodhpur → Jaisalmer (Thar Sunset)' },
  { from: 'JP', to: 'JSM', label: 'Jaipur → Jaisalmer (Royal Marwar)' },
];

export function TrainSearchPage() {
  const navigate = useNavigate();
  const [stations, setStations] = useState<StationDTO[]>([]);
  const [from, setFrom] = useState('JU');
  const [to, setTo] = useState('JSM');
  const [date, setDate] = useState('2027-10-14');
  const [classCode, setClassCode] = useState<CoachClassCode | ''>('');

  useEffect(() => {
    void railwayApi.getStations().then(setStations).catch(() => {});
  }, []);

  const swapStations = () => {
    setFrom(to);
    setTo(from);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams({ from, to, date });
    if (classCode) q.set('classCode', classCode);
    navigate(`/trains?${q.toString()}`);
  };

  return (
    <PageShell
      title="Search Indian Railway Corridors"
      subtitle="Select stations, travel date, and optional coach class to explore live rakes in 3D."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <GlassPanel className="p-6 lg:col-span-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-11 sm:items-end">
              <label className="sm:col-span-5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-stone-400">
                  <MapPin className="h-3.5 w-3.5 text-[#E6D38A]" />
                  Origin Station
                </span>
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                >
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code}) — {s.zone}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex justify-center sm:col-span-1">
                <button
                  type="button"
                  aria-label="Swap stations"
                  onClick={swapStations}
                  className="rounded-full border border-white/15 bg-white/5 p-2.5 text-stone-300 transition hover:border-[#E6D38A] hover:text-[#E6D38A]"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>

              <label className="sm:col-span-5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-stone-400">
                  <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                  Destination Station
                </span>
                <select
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                >
                  {stations.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name} ({s.code}) — {s.zone}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="flex items-center gap-1.5 text-xs font-medium text-stone-400">
                  <Calendar className="h-3.5 w-3.5 text-[#E6D38A]" />
                  Departure Date
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#090B0E] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                />
              </label>

              <div>
                <span className="block text-xs font-medium text-stone-400">
                  Coach Class Preference
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {[
                    { code: '', label: 'All Classes' },
                    { code: 'CC', label: 'CC Chair' },
                    { code: 'EC', label: 'EC Executive' },
                    { code: '1A', label: '1A Suite' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setClassCode(opt.code as CoachClassCode | '')}
                      className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                        classCode === opt.code
                          ? 'bg-[#E6D38A] text-[#090B0E]'
                          : 'border border-white/15 bg-white/5 text-stone-300 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button type="submit" variant="champagne" size="lg" className="w-full sm:w-auto">
              <Search className="h-4 w-4" />
              Search Trains & Launch 3D →
            </Button>
          </form>
        </GlassPanel>

        <GlassPanel variant="emerald" className="flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <Badge tone="champagne">POPULAR DESERT CORRIDORS</Badge>
            <h2 className="mt-3 text-lg font-bold text-white">Featured Routes</h2>
            <p className="mt-1 text-xs text-stone-200/80">
              Jump directly to curated golden-hour Indian Railways rakes.
            </p>
            <div className="mt-4 space-y-2.5">
              {POPULAR_CORRIDORS.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => {
                    setFrom(c.from);
                    setTo(c.to);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-black/25 px-3.5 py-2.5 text-left text-xs font-medium text-white transition hover:border-[#E6D38A]/50"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-white/15 pt-4 text-[11px] text-stone-200/80">
            Broad Gauge `1,676 mm` · Real-time seat & cabin visualization
          </div>
        </GlassPanel>
      </div>
    </PageShell>
  );
}
