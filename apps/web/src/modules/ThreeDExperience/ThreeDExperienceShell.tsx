import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { CoachClassCode } from '@railverse/shared';
import {
  Building2,
  Compass,
  Loader2,
  Mountain,
  Play,
  Search,
  ShieldCheck,
  Sun,
  Ticket,
  Trees,
  Users,
} from 'lucide-react';
import { useBookingStore, type EnvironmentPreset } from '../../store/useBookingStore';
import { useCameraStore } from '../../store/useCameraStore';
import { CarriageCalloutOverlay } from '../CoachExplorer/CarriageCalloutOverlay';
import { ClassIntroOverlay } from '../CoachExplorer/ClassIntroOverlay';
import { ClassSelectionDock } from '../CoachExplorer/ClassSelectionDock';
import { SeatTooltipOverlay } from '../BerthSelection/SeatTooltipOverlay';
import { FloatingTicketCard } from '../TicketConfirmation/FloatingTicketCard';
import { InteriorExploreHud } from '../TicketConfirmation/InteriorExploreHud';
import { CameraStateManager } from './camera/CameraStateManager';
import { AdaptiveQualityRig, useAdaptiveDpr } from './scene/AdaptiveQualityRig';
import { IndianEnvironment } from './scene/IndianEnvironment';
import { IndianTrainRake } from './scene/IndianTrainRake';

export function ThreeDExperienceShell({ trainNumber = '12490' }: { trainNumber?: string }) {
  const { trainNumber: paramTrainNumber } = useParams();
  const [searchParams] = useSearchParams();
  const requestedClass = searchParams.get('class') as CoachClassCode | null;
  const resolvedTrainNumber = paramTrainNumber ?? trainNumber;

  const phase = useBookingStore((s) => s.phase);
  const environmentPreset = useBookingStore((s) => s.environmentPreset);
  const setEnvironmentPreset = useBookingStore((s) => s.setEnvironmentPreset);
  const train = useBookingStore((s) => s.train);
  const loadTrain = useBookingStore((s) => s.loadTrain);
  const setPhase = useBookingStore((s) => s.setPhase);
  const enterClassSeatPicker = useBookingStore((s) => s.enterClassSeatPicker);
  const chooseBerth = useBookingStore((s) => s.chooseBerth);

  const cameraState = useCameraStore((s) => s.cameraState);
  const isTransitioning = useCameraStore((s) => s.isTransitioning);
  const transitionLabel = useCameraStore((s) => s.transitionLabel);
  const transitionTo = useCameraStore((s) => s.transitionTo);
  const resetCamera = useCameraStore((s) => s.resetCamera);

  const [autoTour, setAutoTour] = useState(false);
  const { dpr, qualityTier, handleDecline, handleIncline } = useAdaptiveDpr();

  // Load train and kick off Animation A (LANDING_CAMERA -> TRAIN_OVERVIEW_CAMERA)
  useEffect(() => {
    let cancelled = false;
    resetCamera();
    setPhase('establishing');

    void loadTrain(resolvedTrainNumber).then(() => {
      if (cancelled) return;
      window.setTimeout(() => {
        if (cancelled) return;
        if (requestedClass) {
          enterClassSeatPicker(requestedClass);
        } else if (useBookingStore.getState().phase === 'establishing') {
          transitionTo('TRAIN_OVERVIEW_CAMERA', 'Moving to Train Overview');
        }
      }, 650);
    });

    return () => {
      cancelled = true;
    };
  }, [resolvedTrainNumber, requestedClass, loadTrain, setPhase, resetCamera, transitionTo, enterClassSeatPicker]);

  // Auto-tour mode mirroring the reference reel progression
  useEffect(() => {
    if (!autoTour) return;
    const timers: number[] = [];
    const currentTrain = useBookingStore.getState().train;
    const codes = currentTrain?.coaches.map((c) => c.classCode) ?? ['CC', 'EC', '1A'];

    resetCamera();
    setPhase('establishing');
    timers.push(window.setTimeout(() => transitionTo('TRAIN_OVERVIEW_CAMERA'), 300));
    timers.push(window.setTimeout(() => enterClassSeatPicker(codes[0] ?? 'CC'), 2300));
    timers.push(
      window.setTimeout(() => {
        const b = useBookingStore.getState().selectedBerth;
        if (b) chooseBerth(b);
      }, 4800)
    );
    timers.push(window.setTimeout(() => setPhase('interior'), 7100));
    timers.push(window.setTimeout(() => enterClassSeatPicker(codes[1] ?? 'EC'), 9400));
    timers.push(
      window.setTimeout(() => {
        const b = useBookingStore.getState().selectedBerth;
        if (b) chooseBerth(b);
      }, 11900)
    );
    if (codes[2]) {
      timers.push(window.setTimeout(() => enterClassSeatPicker(codes[2]!), 14400));
      timers.push(
        window.setTimeout(() => {
          const b = useBookingStore.getState().selectedBerth;
          if (b) chooseBerth(b);
        }, 16800)
      );
    }
    timers.push(
      window.setTimeout(() => {
        setPhase('departure');
        transitionTo('LANDING_CAMERA', 'Aerial Departure View');
      }, 19500)
    );
    timers.push(window.setTimeout(() => setAutoTour(false), 21500));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [autoTour, resetCamera, setPhase, transitionTo, enterClassSeatPicker, chooseBerth]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090B0E] select-none">
      {/* Full-viewport 3D Canvas */}
      <Canvas
        shadows
        dpr={dpr}
        camera={{ fov: 38, near: 0.1, far: 420, position: [-30, 4.8, 23] }}
        gl={{ antialias: qualityTier === 'high', toneMappingExposure: 1.05 }}
      >
        <AdaptiveQualityRig
          dpr={dpr}
          qualityTier={qualityTier}
          onDecline={handleDecline}
          onIncline={handleIncline}
        />
        <CameraStateManager />
        <IndianEnvironment />
        <IndianTrainRake />
      </Canvas>

      {/* Minimal Floating Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full border border-white/15 bg-[#090B0E]/65 px-4 py-2 backdrop-blur-xl transition hover:border-[#E6D38A]/45"
          >
            <Compass className="h-4 w-4 text-[#E6D38A]" />
            <span className="text-xs font-extrabold tracking-[0.2em] uppercase text-white">
              RAILVERSE 3D
            </span>
            {train && (
              <span className="hidden text-xs text-stone-300 md:inline">
                · {train.name} ({train.originCode} → {train.destinationCode})
              </span>
            )}
          </Link>

          <span className="hidden rounded-full border border-white/15 bg-[#090B0E]/65 px-3 py-1.5 font-mono text-[10px] text-emerald-300 backdrop-blur-xl xl:inline-block">
            {cameraState}
          </span>
        </div>

        <nav className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* 4 Indian Environment Presets */}
          <div className="hidden items-center gap-1 rounded-full border border-white/15 bg-[#090B0E]/65 p-1 backdrop-blur-xl lg:flex">
            {(
              [
                { id: 'dry', label: 'Thar', icon: Sun },
                { id: 'countryside', label: 'Green', icon: Trees },
                { id: 'urban', label: 'Urban', icon: Building2 },
                { id: 'mountain', label: 'Mountain', icon: Mountain },
              ] as Array<{ id: EnvironmentPreset; label: string; icon: typeof Sun }>
            ).map((p) => {
              const Icon = p.icon;
              const active = environmentPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setEnvironmentPreset(p.id)}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#E6D38A] text-[#090B0E] font-semibold'
                      : 'text-stone-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {p.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setAutoTour((v) => !v)}
            className="flex items-center gap-1.5 rounded-full border border-[#E6D38A]/45 bg-[#E6D38A]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F4E7B2] backdrop-blur-xl transition hover:bg-[#E6D38A]/25"
          >
            <Play className="h-3.5 w-3.5" />
            {autoTour ? 'Stop Tour' : 'Auto Tour'}
          </button>
          <Link
            to="/booking/passengers"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#090B0E]/65 px-3.5 py-1.5 text-xs text-stone-200 backdrop-blur-xl transition hover:bg-white/15 sm:flex"
          >
            <Users className="h-3.5 w-3.5 text-emerald-300" />
            Passengers
          </Link>
          <Link
            to="/search"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090B0E]/65 px-3.5 py-1.5 text-xs text-stone-200 backdrop-blur-xl transition hover:bg-white/15"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
          </Link>
          <Link
            to="/dashboard"
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090B0E]/65 px-3.5 py-1.5 text-xs text-stone-200 backdrop-blur-xl transition hover:bg-white/15"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">My Trips</span>
          </Link>
          <Link
            to="/admin"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#090B0E]/65 px-3.5 py-1.5 text-xs text-stone-200 backdrop-blur-xl transition hover:bg-white/15 md:flex"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>
        </nav>
      </div>

      {/* Transition Loading Pill */}
      {isTransitioning && transitionLabel && (
        <div className="pointer-events-none fixed inset-x-0 top-18 z-40 flex justify-center px-4">
          <div className="rv-glass flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-[#F4E7B2]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E6D38A]" />
            <span>{transitionLabel}</span>
          </div>
        </div>
      )}

      {/* Spatial Booking Overlays */}
      {phase === 'overview' && !isTransitioning && (
        <>
          <CarriageCalloutOverlay />
          <ClassSelectionDock />
        </>
      )}

      {phase === 'classIntro' && <ClassIntroOverlay />}

      {phase === 'seatPicker' && !isTransitioning && <SeatTooltipOverlay />}

      {(phase === 'ticket' || phase === 'confirmed') && !isTransitioning && (
        <FloatingTicketCard />
      )}

      {phase === 'interior' && !isTransitioning && <InteriorExploreHud />}

      {phase === 'departure' && !isTransitioning && (
        <div className="fixed inset-x-0 bottom-8 z-30 flex justify-center gap-3 px-4">
          <button
            type="button"
            onClick={() => {
              setPhase('overview');
              transitionTo('TRAIN_OVERVIEW_CAMERA', 'Moving to Train Overview');
            }}
            className="rounded-full border border-[#E6D38A]/45 bg-[#090B0E]/75 px-6 py-3 text-sm font-semibold text-[#E6D38A] backdrop-blur-xl transition hover:bg-[#090B0E]"
          >
            Explore Another Coach →
          </button>
        </div>
      )}
    </div>
  );
}
