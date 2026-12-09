import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Link, useParams } from 'react-router-dom';
import { formatInr, type CoachSpecDTO } from '@railverse/shared';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { railwayApi } from '../../services/railwayApi';
import { IndianEnvironment } from '../ThreeDExperience/scene/IndianEnvironment';
import { IndianTrainRake } from '../ThreeDExperience/scene/IndianTrainRake';

export function StandaloneCoachPage() {
  const { trainNumber = '14810', coachNumber = 'B1' } = useParams();
  const [coach, setCoach] = useState<CoachSpecDTO | null>(null);
  const [cutaway, setCutaway] = useState(true);

  useEffect(() => {
    void railwayApi.getCoach(trainNumber, coachNumber).then(setCoach).catch(() => setCoach(null));
  }, [trainNumber, coachNumber]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090B0E]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.1, far: 300, position: [0, 16, 14] }}
        gl={{ antialias: true, toneMappingExposure: 1.05 }}
      >
        <OrbitControls target={[0, 1.8, 0]} maxDistance={45} minDistance={4} />
        <IndianEnvironment showOheOverride={!cutaway} />
        {coach && (
          <IndianTrainRake
            interactive={false}
            standaloneCoach={{ ...coach, trackOffsetX: 0 }}
            forceCutaway={cutaway}
          />
        )}
      </Canvas>

      <div className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div className="rv-glass flex items-center gap-3 rounded-full px-4 py-2">
          <Badge tone="champagne">
            COACH {coach?.coachNumber ?? coachNumber} · {coach?.classCode ?? ''}
          </Badge>
          <span className="text-xs font-semibold text-white">
            {coach?.className ?? 'Loading coach...'}
          </span>
          {coach?.isIllustrativeLayout && (
            <span className="text-[10px] text-amber-200/85">
              ({coach.layoutSourceLabel})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="champagne" size="sm" onClick={() => setCutaway((v) => !v)}>
            {cutaway ? 'Show Roof & Windows' : 'Cutaway Interior'}
          </Button>
          <Link to={`/experience/${trainNumber}`}>
            <Button variant="glass" size="sm">Full Rake →</Button>
          </Link>
        </div>
      </div>

      {coach && (
        <div className="fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <div className="rv-glass flex flex-wrap items-center gap-4 rounded-full px-5 py-2.5 text-xs">
            <span className="font-semibold text-white">{coach.layoutLabel}</span>
            <span className="text-stone-300">• {coach.perkLabel}</span>
            <span className="font-mono font-bold text-[#E6D38A]">
              {formatInr(coach.fareInr)} {coach.fareUnitLabel}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
