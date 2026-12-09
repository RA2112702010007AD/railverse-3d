import { useRef, useState } from 'react';
import { PerformanceMonitor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';

export interface Railverse3DMetrics {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  qualityTier: 'high' | 'balanced';
  jsHeapUsedMb: number | null;
}

declare global {
  interface Window {
    __RAILVERSE_3D_METRICS__?: Railverse3DMetrics;
  }
}

/**
 * Adaptive 3D rendering quality rig:
 * - Detects mobile/low-core devices for lean initial pixel ratio.
 * - Uses Drei PerformanceMonitor to scale DPR down on FPS decline and recover on incline.
 * - Exposes lightweight throttled WebGL draw-call & memory diagnostics for E2E auditing.
 */
export function useAdaptiveDpr(): {
  dpr: number;
  qualityTier: 'high' | 'balanced';
  handleDecline: () => void;
  handleIncline: () => void;
} {
  const isMobileOrConstrained =
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4);

  const [qualityTier, setQualityTier] = useState<'high' | 'balanced'>(
    isMobileOrConstrained ? 'balanced' : 'high'
  );
  const [dpr, setDpr] = useState<number>(isMobileOrConstrained ? 1.0 : 1.35);

  return {
    dpr,
    qualityTier,
    handleDecline: () => {
      setQualityTier('balanced');
      setDpr(0.85);
    },
    handleIncline: () => {
      if (!isMobileOrConstrained) {
        setQualityTier('high');
        setDpr(1.35);
      }
    },
  };
}

export function AdaptiveQualityRig({
  dpr,
  qualityTier,
  onDecline,
  onIncline,
}: {
  dpr: number;
  qualityTier: 'high' | 'balanced';
  onDecline: () => void;
  onIncline: () => void;
}) {
  const { gl } = useThree();
  const lastSampleRef = useRef(0);

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    if (now - lastSampleRef.current < 0.5) return;
    lastSampleRef.current = now;

    if (typeof window !== 'undefined') {
      const perfMem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      window.__RAILVERSE_3D_METRICS__ = {
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        dpr,
        qualityTier,
        jsHeapUsedMb: perfMem ? Math.round(perfMem.usedJSHeapSize / (1024 * 1024)) : null,
      };
    }
  });

  return <PerformanceMonitor onDecline={onDecline} onIncline={onIncline} />;
}
