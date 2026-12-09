import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Compass, Eye, Layers, Mountain, Sparkles, Sun, Ticket, Trees } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatInr, type StationDTO, type TrainSummaryDTO } from '@railverse/shared';
import { AppNavbar } from '../../components/ui/AppNavbar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Footer } from '../../components/ui/Footer';
import { GlassPanel } from '../../components/ui/GlassPanel';
import { railwayApi } from '../../services/railwayApi';
import { useBookingStore, type EnvironmentPreset } from '../../store/useBookingStore';
import { HeroTrainCanvas } from '../ThreeDExperience/scene/HeroTrainCanvas';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Select Your Route',
    description: 'Pick an Indian Railways corridor and launch the live broad-gauge 3D rake.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Inspect Cutaway Coaches',
    description: 'Crane overhead to compare Chair Car, Executive Anubhuti, and Maharaja Suites side-by-side.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Dive Into Your Seat',
    description: 'Pick an exact berth or cabin and pan 240° inside your carriage before booking.',
    icon: Eye,
  },
  {
    step: '04',
    title: 'Instant Boarding Pass',
    description: 'Confirm over UPI or Card to receive a live PNR boarding pass over your window view.',
    icon: Ticket,
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const loadTrain = useBookingStore((s) => s.loadTrain);
  const environmentPreset = useBookingStore((s) => s.environmentPreset);
  const setEnvironmentPreset = useBookingStore((s) => s.setEnvironmentPreset);
  const [stations, setStations] = useState<StationDTO[]>([]);
  const [featuredTrains, setFeaturedTrains] = useState<TrainSummaryDTO[]>([]);
  const [from, setFrom] = useState('JU');
  const [to, setTo] = useState('JSM');
  const [date, setDate] = useState('2027-10-14');

  useEffect(() => {
    void loadTrain('12490');
    void railwayApi.getStations().then(setStations).catch(() => {});
    void railwayApi
      .searchTrains({ from: 'JU', to: 'JSM', date: '2027-10-14' })
      .then(setFeaturedTrains)
      .catch(() => {});
  }, [loadTrain]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(
      `/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date)}`
    );
  };

  const heroCoaches = featuredTrains[0]?.coaches ?? [];

  return (
    <div className="min-h-screen bg-[#090B0E] text-stone-100">
      <AppNavbar overlay />

      {/* HERO SECTION: Full-bleed Live 3D Train Environment */}
      <section className="relative flex min-h-[92vh] w-full flex-col justify-end overflow-hidden pb-10 pt-24 sm:pb-14">
        <div className="absolute inset-0 z-0">
          <HeroTrainCanvas />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090B0E] via-[#090B0E]/30 to-[#090B0E]/65" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge tone="champagne">
              <Sparkles className="h-3 w-3" />
              INDIAN RAILWAYS · SPATIAL 3D BOOKING
            </Badge>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              RAILVERSE 3D
            </h1>
            <p className="mt-2 text-lg font-medium text-[#E6D38A] sm:text-2xl">
              Your journey, brought to life.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
              Walk overhead cutaway coaches, inspect every seat or Maharaja suite in real-metre 3D,
              and preview the golden-hour Thar horizon from your window before you book.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to="/experience/12490">
                <Button variant="champagne" size="lg">
                  Explore 3D Train Now
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/trains?from=JU&to=JSM&date=2027-10-14">
                <Button variant="glass" size="lg">
                  Browse Available Trains
                </Button>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold tracking-widest uppercase text-stone-400">
                Scene Preset:
              </span>
              {(
                [
                  { id: 'dry', label: 'Dry Thar', icon: Sun },
                  { id: 'countryside', label: 'Green Countryside', icon: Trees },
                  { id: 'urban', label: 'Urban Rail', icon: Building2 },
                  { id: 'mountain', label: 'Mountain Pass', icon: Mountain },
                ] as Array<{ id: EnvironmentPreset; label: string; icon: typeof Sun }>
              ).map((p) => {
                const Icon = p.icon;
                const active = environmentPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setEnvironmentPreset(p.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                      active
                        ? 'border-[#E6D38A] bg-[#E6D38A]/20 text-[#F4E7B2]'
                        : 'border-white/15 bg-black/35 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floating Glassmorphic Journey Search Panel */}
          <GlassPanel className="mt-8 p-4 sm:p-5">
            <form
              onSubmit={handleSearch}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12"
            >
              <label className="lg:col-span-3">
                <span className="block text-[10px] font-semibold tracking-[0.16em] uppercase text-stone-400">
                  From Station
                </span>
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E]/80 px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                >
                  {stations.length === 0 ? (
                    <option value="JU">Jodhpur Jn (JU)</option>
                  ) : (
                    stations.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="lg:col-span-3">
                <span className="block text-[10px] font-semibold tracking-[0.16em] uppercase text-stone-400">
                  To Station
                </span>
                <select
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E]/80 px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                >
                  {stations.length === 0 ? (
                    <option value="JSM">Jaisalmer (JSM)</option>
                  ) : (
                    stations.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="lg:col-span-3">
                <span className="block text-[10px] font-semibold tracking-[0.16em] uppercase text-stone-400">
                  Journey Date
                </span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#090B0E]/80 px-3 py-2.5 text-sm text-white outline-none focus:border-[#E6D38A]"
                />
              </label>

              <div className="flex items-end lg:col-span-3">
                <Button type="submit" variant="emerald" size="lg" className="w-full">
                  Explore Trains →
                </Button>
              </div>
            </form>
          </GlassPanel>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#E6D38A]">
              SPATIAL BOOKING WORKFLOW
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              How RAILVERSE 3D Works
            </h2>
          </div>
          <p className="max-w-md text-sm text-stone-400">
            Zero cluttered seat charts. Every decision happens directly inside the live 3D rake.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <GlassPanel key={item.step} className="p-5 transition hover:border-[#E6D38A]/35">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#E6D38A]">
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-emerald-300" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                  {item.description}
                </p>
              </GlassPanel>
            );
          })}
        </div>
      </section>

      {/* FEATURED TRAIN CATEGORIES */}
      <section className="border-t border-white/8 bg-[#111419]/60 px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-emerald-300">
                CURATED INDIAN RAILWAY CABINS
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Featured Coach Categories
              </h2>
            </div>
            <Link to="/experience/12490">
              <Button variant="glass">Enter Interactive 3D →</Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {heroCoaches.map((coach) => {
              const variant =
                coach.classCode === 'EC'
                  ? 'emerald'
                  : coach.classCode === '1A'
                    ? 'champagne'
                    : 'midnight';

              return (
                <GlassPanel
                  key={coach.id}
                  variant={variant}
                  className="flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge tone={coach.classCode === '1A' ? 'champagne' : 'emerald'}>
                        COACH {coach.coachNumber} · {coach.classCode}
                      </Badge>
                      <span className="font-mono text-xs text-stone-300">
                        {coach.availableUnits}/{coach.totalUnits} open
                      </span>
                    </div>
                    <h3 className="mt-4 text-2xl font-bold text-white">{coach.className}</h3>
                    <p className="mt-1 text-sm text-[#E6D38A]">
                      {formatInr(coach.fareInr)} {coach.fareUnitLabel}
                    </p>
                    <ul className="mt-4 space-y-1.5 text-xs text-stone-300">
                      <li>• {coach.layoutLabel}</li>
                      <li>• {coach.perkLabel}</li>
                    </ul>
                  </div>

                  <div className="mt-6">
                    <Link to="/experience/12490">
                      <Button variant="champagne" className="w-full">
                        Inspect in 3D →
                      </Button>
                    </Link>
                  </div>
                </GlassPanel>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
