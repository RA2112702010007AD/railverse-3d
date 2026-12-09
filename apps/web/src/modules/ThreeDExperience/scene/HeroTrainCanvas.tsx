import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AdaptiveQualityRig, useAdaptiveDpr } from './AdaptiveQualityRig';
import { IndianEnvironment } from './IndianEnvironment';
import { IndianTrainRake } from './IndianTrainRake';

function HeroCameraDrift() {
  const target = useRef(new THREE.Vector3(-26, 2.3, 0));
  useFrame(({ camera, clock }) => {
    const t = clock.getElapsedTime();
    camera.position.set(
      -42 + Math.sin(t * 0.16) * 5,
      4.2 + Math.sin(t * 0.22) * 0.35,
      21 + Math.cos(t * 0.16) * 1.5
    );
    target.current.set(-24 + Math.sin(t * 0.16) * 3, 2.3, 0);
    camera.lookAt(target.current);
  });
  return null;
}

export function HeroTrainCanvas() {
  const { dpr, qualityTier, handleDecline, handleIncline } = useAdaptiveDpr();

  return (
    <Canvas
      shadows={qualityTier === 'high'}
      dpr={dpr}
      camera={{ fov: 38, near: 0.1, far: 400, position: [-42, 4.2, 21] }}
      gl={{ antialias: qualityTier === 'high', toneMappingExposure: 1.05 }}
    >
      <AdaptiveQualityRig
        dpr={dpr}
        qualityTier={qualityTier}
        onDecline={handleDecline}
        onIncline={handleIncline}
      />
      <HeroCameraDrift />
      <IndianEnvironment showOheOverride />
      <IndianTrainRake interactive={false} />
    </Canvas>
  );
}
