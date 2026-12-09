import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import { INDIAN_RAIL_METRICS } from '@railverse/shared';
import * as THREE from 'three';
import { useBookingStore, type EnvironmentPreset } from '../../../store/useBookingStore';
import { useCameraStore } from '../../../store/useCameraStore';
import {
  createBallastBedGeometry,
  createSteelRailGeometry,
} from './geometryHelpers';
import {
  createBallastTexture,
  createGroundTexture,
} from './textures/proceduralTextures';

interface PresetConfig {
  label: string;
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  skyTurbidity: number;
  skyRayleigh: number;
  groundBase: string;
  groundAccent: string;
  groundSpeckle: string;
  hillColor: string;
  treeFoliageColor: string;
  treeTrunkColor: string;
}

export const ENVIRONMENT_PRESETS: Record<EnvironmentPreset, PresetConfig> = {
  dry: {
    label: 'Dry Thar Desert',
    sunPos: [-52, 7.2, -125],
    sunColor: '#FFB670',
    sunIntensity: 2.8,
    hemiSky: '#8AAEE8',
    hemiGround: '#C9754D',
    fogColor: '#DDA07A',
    fogNear: 62,
    fogFar: 225,
    skyTurbidity: 7.5,
    skyRayleigh: 2.5,
    groundBase: '#D68356',
    groundAccent: '#BF6B41',
    groundSpeckle: '#9E5232',
    hillColor: '#A9583B',
    treeFoliageColor: '#697248',
    treeTrunkColor: '#5B3D2C',
  },
  countryside: {
    label: 'Green Countryside',
    sunPos: [-45, 22, -100],
    sunColor: '#FFE1A8',
    sunIntensity: 2.6,
    hemiSky: '#9BD2FF',
    hemiGround: '#4F7739',
    fogColor: '#B8D4B2',
    fogNear: 75,
    fogFar: 240,
    skyTurbidity: 3.5,
    skyRayleigh: 1.4,
    groundBase: '#4F7B3B',
    groundAccent: '#689646',
    groundSpeckle: '#3D622D',
    hillColor: '#3E5E43',
    treeFoliageColor: '#2E6930',
    treeTrunkColor: '#4E3728',
  },
  urban: {
    label: 'Urban Railway',
    sunPos: [-35, 11, -110],
    sunColor: '#FFBA86',
    sunIntensity: 2.1,
    hemiSky: '#7C8EB8',
    hemiGround: '#44464C',
    fogColor: '#908B97',
    fogNear: 55,
    fogFar: 200,
    skyTurbidity: 9.0,
    skyRayleigh: 2.8,
    groundBase: '#4C4B4F',
    groundAccent: '#5C5B60',
    groundSpeckle: '#38373B',
    hillColor: '#2D303A',
    treeFoliageColor: '#3A5E3B',
    treeTrunkColor: '#463529',
  },
  mountain: {
    label: 'Mountain Pass',
    sunPos: [-48, 16, -95],
    sunColor: '#FFD6A0',
    sunIntensity: 2.65,
    hemiSky: '#A8C9F0',
    hemiGround: '#47574B',
    fogColor: '#A9BAC9',
    fogNear: 50,
    fogFar: 195,
    skyTurbidity: 4.5,
    skyRayleigh: 1.9,
    groundBase: '#53624D',
    groundAccent: '#69765E',
    groundSpeckle: '#3E483C',
    hillColor: '#3E4E4A',
    treeFoliageColor: '#214A35',
    treeTrunkColor: '#3D2B22',
  },
};

export function IndianEnvironment({ showOheOverride }: { showOheOverride?: boolean }) {
  const presetKey = useBookingStore((s) => s.environmentPreset);
  const hideOheLive = useCameraStore((s) => s.hideOheLive);
  const cameraState = useCameraStore((s) => s.cameraState);
  const isTransitioning = useCameraStore((s) => s.isTransitioning);
  const preset = ENVIRONMENT_PRESETS[presetKey];

  const isOverheadCutaway =
    showOheOverride !== undefined ? !showOheOverride : hideOheLive;
  const isInteriorCruise =
    !isTransitioning &&
    (cameraState === 'INTERIOR_CAMERA' || cameraState === 'CABIN_CAMERA');

  const sleepersRef = useRef<THREE.InstancedMesh>(null);
  const clipsRef = useRef<THREE.InstancedMesh>(null);
  const oheMastsRef = useRef<THREE.InstancedMesh>(null);
  const oheArmsRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunksRef = useRef<THREE.InstancedMesh>(null);
  const treeCrownsRef = useRef<THREE.InstancedMesh>(null);
  const urbanBlocksRef = useRef<THREE.InstancedMesh>(null);
  const signalPostRef = useRef<THREE.Group>(null);
  const kmPostRef = useRef<THREE.Group>(null);
  const hillsGroupRef = useRef<THREE.Group>(null);
  const cruiseOffsetRef = useRef(0);
  const wasCruisingRef = useRef(false);
  const frameDummy = useMemo(() => new THREE.Object3D(), []);

  const trackLength = 190;
  const sleeperCount = 310;
  const oheCount = 10;
  const rockCount = 90;
  const treeCount = 72;
  const urbanCount = 28;

  const railGeometry = useMemo(() => createSteelRailGeometry(trackLength), []);
  const ballastGeometry = useMemo(
    () => createBallastBedGeometry(trackLength, INDIAN_RAIL_METRICS.ballastWidthM),
    []
  );
  const ballastTexture = useMemo(() => createBallastTexture(), []);
  const groundTexture = useMemo(
    () =>
      createGroundTexture(preset.groundBase, preset.groundAccent, preset.groundSpeckle),
    [preset.groundBase, preset.groundAccent, preset.groundSpeckle]
  );

  // Terrain mesh sculpted per environment preset
  const terrainGeometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(400, 290, 120, 80);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    if (pos) {
      for (let i = 0; i < pos.count; i += 1) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const trackCorridor = THREE.MathUtils.smoothstep(Math.abs(z), 3.6, 15);
        let h = 0;

        if (presetKey === 'dry') {
          h =
            (Math.sin(x * 0.042 + z * 0.072) * 1.55 +
              Math.cos(x * 0.02 - z * 0.05) * 1.2 +
              Math.sin(x * 0.16 + z * 0.28) * 0.14) *
            trackCorridor;
        } else if (presetKey === 'countryside') {
          h =
            (Math.sin(x * 0.025) * 1.1 + Math.cos(z * 0.035) * 0.9) * trackCorridor;
        } else if (presetKey === 'urban') {
          h = 0.02 * trackCorridor;
        } else if (presetKey === 'mountain') {
          const ridge = Math.max(0, Math.abs(z) - 12) * 0.36;
          h =
            (ridge + Math.sin(x * 0.055 + z * 0.04) * 3.8 + Math.cos(x * 0.09) * 1.6) *
            trackCorridor;
        }
        pos.setY(i, h - 0.08);
      }
      geo.computeVertexNormals();
    }
    return geo;
  }, [presetKey]);

  const halfGauge = INDIAN_RAIL_METRICS.broadGaugeWidthM / 2;

  const instanceSpecs = useMemo(() => {
    const sleeperSpan = sleeperCount * INDIAN_RAIL_METRICS.sleeperPitchM;
    const sleeperStartX = -(sleeperSpan / 2);
    const sleepers = Array.from({ length: sleeperCount }, (_, i) => ({
      x: sleeperStartX + i * INDIAN_RAIL_METRICS.sleeperPitchM,
    }));

    const oheSpan = oheCount * 18;
    const ohe = Array.from({ length: oheCount }, (_, i) => ({
      x: -81 + i * 18,
    }));

    const rocks = Array.from({ length: rockCount }, (_, i) => {
      const rx = ((i * 59 + Math.round(Math.sin(i * 1.9) * 17)) % 175) - 87.5;
      const side = i % 2 === 0 ? 1 : -1;
      const rz = side * (6.2 + Math.abs(Math.sin(i * 2.37)) * 42);
      const s = presetKey === 'urban' ? 0.001 : 0.24 + ((i * 11) % 9) * 0.06;
      return { x: rx, z: rz, rotY: (i * 0.8) % Math.PI, s };
    });

    const trees = Array.from({ length: treeCount }, (_, i) => {
      const tx = ((i * 53) % 176) - 88;
      const side = i % 2 === 0 ? -1 : 1;
      const baseZ = 10 + ((i * 29) % 50);
      const tz =
        side > 0 && tx > -58 && tx < -6 ? side * Math.max(baseZ, 29) : side * baseZ;
      const isZero = presetKey === 'urban' && i % 3 !== 0;
      const baseScale =
        presetKey === 'dry'
          ? 0.45 + (i % 4) * 0.12
          : presetKey === 'countryside'
            ? 1.0 + (i % 5) * 0.22
            : presetKey === 'mountain'
              ? 1.2 + (i % 4) * 0.25
              : isZero
                ? 0.001
                : 0.85;
      return { x: tx, z: tz, baseScale };
    });

    const urbanSpan = urbanCount * 6.4;
    const urban = Array.from({ length: urbanCount }, (_, i) => {
      const bx = -84 + i * 6.4;
      const bz = i % 2 === 0 ? -24 - (i % 4) * 6 : -34 - (i % 3) * 8;
      const bh = presetKey === 'urban' ? 10 + (i % 6) * 5.5 : 0.001;
      const bw = 4.6 + (i % 3) * 1.4;
      return { x: bx, z: bz, bh, bw };
    });

    return { sleeperSpan, sleepers, oheSpan, ohe, rocks, trees, urbanSpan, urban };
  }, [presetKey]);

  const applyEnvironmentOffset = (offset: number) => {
    const wrap = (x: number, span: number) =>
      ((((x + span / 2) % span) + span) % span) - span / 2;

    if (sleepersRef.current && clipsRef.current) {
      for (let i = 0; i < sleeperCount; i += 1) {
        const sleeper = instanceSpecs.sleepers[i];
        if (!sleeper) continue;
        const sx = wrap(sleeper.x + offset, instanceSpecs.sleeperSpan);
        frameDummy.position.set(sx, 0.19, 0);
        frameDummy.rotation.set(0, 0, 0);
        frameDummy.scale.set(1, 1, 1);
        frameDummy.updateMatrix();
        sleepersRef.current.setMatrixAt(i, frameDummy.matrix);

        frameDummy.position.set(sx, 0.255, -halfGauge);
        frameDummy.updateMatrix();
        clipsRef.current.setMatrixAt(i * 2, frameDummy.matrix);

        frameDummy.position.set(sx, 0.255, halfGauge);
        frameDummy.updateMatrix();
        clipsRef.current.setMatrixAt(i * 2 + 1, frameDummy.matrix);
      }
      sleepersRef.current.instanceMatrix.needsUpdate = true;
      clipsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (oheMastsRef.current && oheArmsRef.current) {
      for (let i = 0; i < oheCount; i += 1) {
        const oheSpec = instanceSpecs.ohe[i];
        if (!oheSpec) continue;
        const mx = wrap(oheSpec.x + offset, instanceSpecs.oheSpan);
        frameDummy.position.set(mx, 3.35, -2.55);
        frameDummy.rotation.set(0, 0, 0);
        frameDummy.scale.set(1, 1, 1);
        frameDummy.updateMatrix();
        oheMastsRef.current.setMatrixAt(i, frameDummy.matrix);

        frameDummy.position.set(mx, 5.85, -1.28);
        frameDummy.updateMatrix();
        oheArmsRef.current.setMatrixAt(i, frameDummy.matrix);
      }
      oheMastsRef.current.instanceMatrix.needsUpdate = true;
      oheArmsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (rocksRef.current) {
      for (let i = 0; i < rockCount; i += 1) {
        const spec = instanceSpecs.rocks[i];
        if (!spec) continue;
        const rx = wrap(spec.x + offset, 180);
        frameDummy.position.set(rx, 0.04, spec.z);
        frameDummy.rotation.set(0, spec.rotY, 0);
        frameDummy.scale.set(spec.s * 1.4, spec.s * 0.65, spec.s);
        frameDummy.updateMatrix();
        rocksRef.current.setMatrixAt(i, frameDummy.matrix);
      }
      rocksRef.current.instanceMatrix.needsUpdate = true;
    }

    if (treeTrunksRef.current && treeCrownsRef.current) {
      for (let i = 0; i < treeCount; i += 1) {
        const spec = instanceSpecs.trees[i];
        if (!spec) continue;
        const tx = wrap(spec.x + offset, 180);
        const trunkH = 2.4 * spec.baseScale;
        frameDummy.position.set(tx, trunkH / 2 - 0.05, spec.z);
        frameDummy.rotation.set(0, 0, 0);
        frameDummy.scale.set(spec.baseScale, spec.baseScale, spec.baseScale);
        frameDummy.updateMatrix();
        treeTrunksRef.current.setMatrixAt(i, frameDummy.matrix);

        frameDummy.position.set(tx, trunkH + 1.1 * spec.baseScale, spec.z);
        frameDummy.scale.set(
          presetKey === 'mountain' ? spec.baseScale * 0.9 : spec.baseScale * 1.35,
          presetKey === 'mountain' ? spec.baseScale * 1.8 : spec.baseScale * 1.1,
          presetKey === 'mountain' ? spec.baseScale * 0.9 : spec.baseScale * 1.35
        );
        frameDummy.updateMatrix();
        treeCrownsRef.current.setMatrixAt(i, frameDummy.matrix);
      }
      treeTrunksRef.current.instanceMatrix.needsUpdate = true;
      treeCrownsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (urbanBlocksRef.current) {
      for (let i = 0; i < urbanCount; i += 1) {
        const spec = instanceSpecs.urban[i];
        if (!spec) continue;
        const bx = wrap(spec.x + offset * 0.65, instanceSpecs.urbanSpan);
        frameDummy.position.set(bx, spec.bh / 2, spec.z);
        frameDummy.rotation.set(0, 0, 0);
        frameDummy.scale.set(spec.bw, spec.bh, spec.bw * 0.9);
        frameDummy.updateMatrix();
        urbanBlocksRef.current.setMatrixAt(i, frameDummy.matrix);
      }
      urbanBlocksRef.current.instanceMatrix.needsUpdate = true;
    }

    if (signalPostRef.current) {
      signalPostRef.current.position.x = wrap(-60 + offset, 180);
    }
    if (kmPostRef.current) {
      kmPostRef.current.position.x = wrap(28 + offset, 180);
    }
    if (hillsGroupRef.current) {
      // Distant parallax motion for hills visible beyond coach windows
      hillsGroupRef.current.position.x = (((offset * 0.16) % 160) + 160) % 160 - 80;
    }

    groundTexture.offset.x = -((offset * groundTexture.repeat.x) / 400) % 1;
    ballastTexture.offset.x = -((offset * ballastTexture.repeat.x) / trackLength) % 1;
  };

  useLayoutEffect(() => {
    cruiseOffsetRef.current = 0;
    applyEnvironmentOffset(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetKey, halfGauge]);

  useFrame((_, rawDelta) => {
    if (isInteriorCruise) {
      wasCruisingRef.current = true;
      const dt = Math.min(rawDelta, 0.05);
      // Forward train speed in -X makes countryside scroll smoothly along +X past windows
      cruiseOffsetRef.current += dt * 13.5;
      applyEnvironmentOffset(cruiseOffsetRef.current);
    } else if (wasCruisingRef.current) {
      wasCruisingRef.current = false;
      cruiseOffsetRef.current = 0;
      applyEnvironmentOffset(0);
    }
  });

  return (
    <group name={`indian_environment_${presetKey}`}>
      <Sky
        sunPosition={preset.sunPos}
        turbidity={preset.skyTurbidity}
        rayleigh={preset.skyRayleigh}
        mieCoefficient={0.009}
      />
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* IBL Reflections for metallic steel rails, bogies & glass */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="ring"
          intensity={2.2}
          color={preset.sunColor}
          scale={18}
          position={[-20, 12, -25]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color={preset.hemiSky}
          scale={[60, 20, 1]}
          position={[0, 24, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Atmospheric & Golden-Hour Directional Lighting */}
      <ambientLight intensity={0.42} color="#FFE8CE" />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, 0.72]} />
      <directionalLight
        position={[-44, 22, -48]}
        intensity={preset.sunIntensity}
        color={preset.sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={40}
        shadow-camera-bottom={-40}
      />

      {/* Ground Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>

      {/* Distant Hills / Mesas / Peaks */}
      {presetKey !== 'urban' && (
        <group ref={hillsGroupRef} name="distant_hills">
          <mesh position={[-32, 10, -94]} castShadow receiveShadow>
            <cylinderGeometry
              args={
                presetKey === 'mountain'
                  ? [6, 29, 32, 12]
                  : presetKey === 'countryside'
                    ? [14, 34, 18, 16]
                    : [20, 28, 22, 16]
              }
            />
            <meshStandardMaterial color={preset.hillColor} roughness={0.93} />
          </mesh>
          <mesh position={[38, 8, -104]} receiveShadow>
            <cylinderGeometry
              args={
                presetKey === 'mountain'
                  ? [5, 24, 28, 12]
                  : [14, 24, 17, 14]
              }
            />
            <meshStandardMaterial color={preset.hillColor} roughness={0.94} />
          </mesh>
        </group>
      )}

      {/* Urban Platform & Skyline (Urban preset only) */}
      {presetKey === 'urban' && (
        <group name="urban_station_infrastructure">
          <mesh position={[0, 0.52, -4.15]} receiveShadow castShadow>
            <boxGeometry args={[125, 1.04, 4.4]} />
            <meshStandardMaterial color="#6A6A6E" roughness={0.85} />
          </mesh>
          {/* Yellow tactile safety edge strip */}
          <mesh position={[0, 1.05, -2.1]}>
            <boxGeometry args={[125, 0.03, 0.22]} />
            <meshStandardMaterial color="#E6B830" roughness={0.5} />
          </mesh>
          {/* Station shelter pillars & warm platform lamps */}
          {[-42, -14, 14, 42].map((px) => (
            <group key={px} position={[px, 0, -4.6]}>
              <mesh position={[0, 2.7, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.16, 3.4, 10]} />
                <meshStandardMaterial color="#2D323B" metalness={0.5} roughness={0.4} />
              </mesh>
              <pointLight position={[0, 4.0, 1.2]} intensity={2.2} distance={16} color="#FFD89A" />
            </group>
          ))}
        </group>
      )}

      {/* Urban Background Skyline */}
      <instancedMesh ref={urbanBlocksRef} args={[undefined, undefined, urbanCount]} receiveShadow castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={preset.hillColor} roughness={0.85} />
      </instancedMesh>

      {/* Mountain Stone Retaining Wall */}
      {presetKey === 'mountain' && (
        <mesh position={[0, 1.5, -5.2]} receiveShadow castShadow>
          <boxGeometry args={[150, 3.2, 0.8]} />
          <meshStandardMaterial color="#58544E" roughness={0.95} />
        </mesh>
      )}

      {/* Sloped Trapezoidal Crushed-Stone Ballast Bed */}
      <mesh geometry={ballastGeometry} position={[0, 0, 0]} receiveShadow>
        <meshStandardMaterial
          map={ballastTexture}
          roughness={0.95}
          metalness={0.04}
        />
      </mesh>

      {/* Instanced PSC Concrete Sleepers */}
      <instancedMesh
        ref={sleepersRef}
        args={[undefined, undefined, sleeperCount]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[0.24, 0.12, 2.58]} />
        <meshStandardMaterial color="#96928D" roughness={0.85} />
      </instancedMesh>

      {/* Instanced Pandrol Rail Fasteners */}
      <instancedMesh ref={clipsRef} args={[undefined, undefined, sleeperCount * 2]}>
        <boxGeometry args={[0.14, 0.04, 0.22]} />
        <meshStandardMaterial color="#36393F" metalness={0.75} roughness={0.4} />
      </instancedMesh>

      {/* 1,676 mm Broad Gauge Extruded I-Profile Steel Rails */}
      <mesh geometry={railGeometry} position={[0, 0.25, -halfGauge]} castShadow>
        <meshStandardMaterial color="#C8CDD3" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh geometry={railGeometry} position={[0, 0.25, halfGauge]} castShadow>
        <meshStandardMaterial color="#C8CDD3" metalness={0.92} roughness={0.22} />
      </mesh>

      {/* Indian Railway 3-Aspect Colour-Light Signal Post */}
      <group ref={signalPostRef} name="indian_signal_post" position={[-60, 0, 2.65]}>
        <mesh position={[0, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 5.0, 12]} />
          <meshStandardMaterial color="#D8D9DC" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 4.75, 0]} castShadow>
          <boxGeometry args={[0.38, 1.05, 0.34]} />
          <meshStandardMaterial color="#181A1F" roughness={0.6} />
        </mesh>
        <mesh position={[-0.2, 5.05, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#20E088" emissive="#20E088" emissiveIntensity={2.5} />
        </mesh>
        <mesh position={[-0.2, 4.75, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#453A12" />
        </mesh>
        <mesh position={[-0.2, 4.45, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#451515" />
        </mesh>
      </group>

      {/* Kilometre Milestone Board (104/6) */}
      <group ref={kmPostRef} name="km_milestone_post" position={[28, 0, 2.55]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.14, 1.1, 0.14]} />
          <meshStandardMaterial color="#D9B43A" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.95, 0.08]}>
          <boxGeometry args={[0.42, 0.32, 0.04]} />
          <meshStandardMaterial color="#F2D04E" roughness={0.5} />
        </mesh>
      </group>

      {/* 25 kV AC OHE Catenary Masts & Contact Wire (hidden in overhead cutaway mode) */}
      {!isOverheadCutaway && (
        <group name="ohe_catenary_system">
          <instancedMesh ref={oheMastsRef} args={[undefined, undefined, oheCount]} castShadow>
            <boxGeometry args={[0.2, 6.7, 0.2]} />
            <meshStandardMaterial color="#8E949C" metalness={0.7} roughness={0.35} />
          </instancedMesh>
          <instancedMesh ref={oheArmsRef} args={[undefined, undefined, oheCount]} castShadow>
            <boxGeometry args={[0.1, 0.12, 2.7]} />
            <meshStandardMaterial color="#A0A6AE" metalness={0.7} roughness={0.35} />
          </instancedMesh>
          {/* Contact Wire + Catenary Wire */}
          <mesh position={[0, 5.55, 0]}>
            <boxGeometry args={[trackLength, 0.025, 0.025]} />
            <meshStandardMaterial color="#383B40" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 6.25, 0]}>
            <boxGeometry args={[trackLength, 0.02, 0.02]} />
            <meshStandardMaterial color="#383B40" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Instanced Boulders */}
      <instancedMesh ref={rocksRef} args={[undefined, undefined, rockCount]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={preset.hillColor} roughness={0.92} />
      </instancedMesh>

      {/* Instanced Indian Trees & Vegetation */}
      <instancedMesh ref={treeTrunksRef} args={[undefined, undefined, treeCount]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.4, 8]} />
        <meshStandardMaterial color={preset.treeTrunkColor} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={treeCrownsRef} args={[undefined, undefined, treeCount]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial color={preset.treeFoliageColor} roughness={0.88} />
      </instancedMesh>
    </group>
  );
}
