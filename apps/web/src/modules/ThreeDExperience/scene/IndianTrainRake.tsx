import { useLayoutEffect, useMemo, useRef } from 'react';
import { INDIAN_RAIL_METRICS, type CoachSpecDTO } from '@railverse/shared';
import * as THREE from 'three';
import { useBookingStore } from '../../../store/useBookingStore';
import { ModularCoach } from './coaches/ModularCoach';
import {
  createCurvedRoofGeometry,
  createFlangedWheelGeometry,
} from './geometryHelpers';
import { createLocoLiveryTexture } from './textures/proceduralTextures';

const AXLE_CENTER_Y = 0.965;
const HALF_GAUGE = INDIAN_RAIL_METRICS.broadGaugeWidthM / 2;

function TrainWheelsets({ axlePositionsX }: { axlePositionsX: number[] }) {
  const wheelGeo = useMemo(() => createFlangedWheelGeometry(), []);
  const wheelsRef = useRef<THREE.InstancedMesh>(null);
  const axlesRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    if (!wheelsRef.current || !axlesRef.current) return;
    const dummy = new THREE.Object3D();

    axlePositionsX.forEach((ax, i) => {
      dummy.position.set(ax, AXLE_CENTER_Y, 0);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      axlesRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(ax, AXLE_CENTER_Y, -HALF_GAUGE);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      wheelsRef.current!.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(ax, AXLE_CENTER_Y, HALF_GAUGE);
      dummy.rotation.set(0, Math.PI, 0);
      dummy.updateMatrix();
      wheelsRef.current!.setMatrixAt(i * 2 + 1, dummy.matrix);
    });

    axlesRef.current.instanceMatrix.needsUpdate = true;
    wheelsRef.current.instanceMatrix.needsUpdate = true;
  }, [axlePositionsX]);

  return (
    <group name="train_wheelsets">
      <instancedMesh ref={wheelsRef} args={[wheelGeo, undefined, axlePositionsX.length * 2]} castShadow>
        <meshStandardMaterial color="#8A8F96" metalness={0.85} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={axlesRef} args={[undefined, undefined, axlePositionsX.length]}>
        <cylinderGeometry args={[0.085, 0.085, INDIAN_RAIL_METRICS.broadGaugeWidthM + 0.35, 10]} />
        <meshStandardMaterial color="#2B2E33" metalness={0.7} roughness={0.45} />
      </instancedMesh>
    </group>
  );
}

function IndianLocomotive({ positionX }: { positionX: number }) {
  const L = INDIAN_RAIL_METRICS.locomotiveLengthM;
  const W = INDIAN_RAIL_METRICS.lhbCoachWidthM;
  const floorY = INDIAN_RAIL_METRICS.lhbFloorHeightM;

  const roofGeo = useMemo(() => createCurvedRoofGeometry(L, W), [L, W]);
  const locoTexture = useMemo(() => createLocoLiveryTexture('WAP-7 · 30412'), []);

  return (
    <group name="locomotive_wap7" position={[positionX, 0, 0]}>
      <mesh position={[0, floorY - 0.14, 0]} castShadow>
        <boxGeometry args={[L + 0.4, 0.34, W - 0.06]} />
        <meshStandardMaterial color="#181B20" metalness={0.65} roughness={0.45} />
      </mesh>
      <mesh position={[-L / 2 - 1.15, 0.72, 0]} rotation={[0, 0, 0.25]} castShadow>
        <boxGeometry args={[0.85, 0.55, W - 0.22]} />
        <meshStandardMaterial color="#C83E2B" roughness={0.45} />
      </mesh>

      {[-6.2, 6.2].map((bx, idx) => (
        <group key={bx} name={`loco_bogie_${idx + 1}`} position={[bx, 0, 0]}>
          <mesh position={[0, AXLE_CENTER_Y + 0.08, -1.06]} castShadow>
            <boxGeometry args={[4.4, 0.32, 0.22]} />
            <meshStandardMaterial color="#23262B" metalness={0.7} roughness={0.42} />
          </mesh>
          <mesh position={[0, AXLE_CENTER_Y + 0.08, 1.06]} castShadow>
            <boxGeometry args={[4.4, 0.32, 0.22]} />
            <meshStandardMaterial color="#23262B" metalness={0.7} roughness={0.42} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, floorY + 1.25, 0]} castShadow>
        <boxGeometry args={[L, 2.35, W]} />
        <meshStandardMaterial map={locoTexture} metalness={0.42} roughness={0.32} />
      </mesh>

      <mesh position={[-L / 2 - 0.75, floorY + 0.88, 0]} castShadow>
        <boxGeometry args={[1.65, 1.68, W - 0.08]} />
        <meshStandardMaterial color="#E6D38A" metalness={0.48} roughness={0.28} />
      </mesh>
      <mesh position={[-L / 2 - 0.65, floorY + 1.88, 0]} rotation={[0, 0, -0.45]} castShadow>
        <boxGeometry args={[1.6, 0.95, W - 0.14]} />
        <meshStandardMaterial color="#ECEEF2" metalness={0.45} roughness={0.25} />
      </mesh>
      <mesh position={[-L / 2 - 0.98, floorY + 1.82, 0]} rotation={[0, 0, -0.45]}>
        <boxGeometry args={[0.12, 0.72, W - 0.45]} />
        <meshPhysicalMaterial color="#182738" metalness={0.25} roughness={0.1} />
      </mesh>

      <mesh position={[-L / 2 - 1.58, floorY + 1.15, -0.45]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#FFF6DA" emissive="#FFE5A3" emissiveIntensity={3.5} />
      </mesh>
      <mesh position={[-L / 2 - 1.58, floorY + 1.15, 0.45]}>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color="#FFF6DA" emissive="#FFE5A3" emissiveIntensity={3.5} />
      </mesh>
      <pointLight position={[-L / 2 - 2.2, floorY + 1.15, 0]} intensity={2.6} distance={24} color="#FFF0C8" />

      <mesh position={[-L / 2 + 1.2, INDIAN_RAIL_METRICS.lhbRoofHeightM + 0.24, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.2, 12]} />
        <meshStandardMaterial color="#FF9500" emissive="#FF8800" emissiveIntensity={2.8} />
      </mesh>

      <mesh geometry={roofGeo} position={[0, INDIAN_RAIL_METRICS.lhbRoofHeightM - 0.32, 0]} castShadow>
        <meshStandardMaterial color="#E5E7EB" metalness={0.5} roughness={0.28} />
      </mesh>

      <group name="pantograph_front" position={[-5.2, INDIAN_RAIL_METRICS.lhbRoofHeightM + 0.12, 0]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[1.4, 0.12, 1.3]} />
          <meshStandardMaterial color="#383C42" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0.4, 0.55, 0]} rotation={[0, 0, -0.58]}>
          <boxGeometry args={[0.07, 1.25, 0.07]} />
          <meshStandardMaterial color="#C83E2B" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[-0.1, 1.18, 0]} rotation={[0, 0, 0.62]}>
          <boxGeometry args={[0.06, 1.35, 0.06]} />
          <meshStandardMaterial color="#C83E2B" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.45, 1.48, 0]}>
          <boxGeometry args={[0.24, 0.05, 1.45]} />
          <meshStandardMaterial color="#D1D5DB" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

function CoachGangway({ x, index }: { x: number; index: number }) {
  return (
    <group name={`gangway_${index}`} position={[x, 0, 0]}>
      <mesh position={[0, INDIAN_RAIL_METRICS.lhbFloorHeightM + 1.15, 0]} castShadow>
        <boxGeometry args={[0.78, 2.15, 1.38]} />
        <meshStandardMaterial color="#1A1B1E" roughness={0.88} />
      </mesh>
      <mesh position={[0, INDIAN_RAIL_METRICS.lhbFloorHeightM - 0.14, 0]}>
        <boxGeometry args={[0.92, 0.22, 0.42]} />
        <meshStandardMaterial color="#2D3036" metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function IndianTrainRake({
  interactive = true,
  standaloneCoach,
  forceCutaway,
}: {
  interactive?: boolean;
  standaloneCoach?: CoachSpecDTO;
  forceCutaway?: boolean;
}) {
  const train = useBookingStore((s) => s.train);
  const coaches = standaloneCoach ? [standaloneCoach] : (train?.coaches ?? []);
  const firstCoachX = coaches[0]?.trackOffsetX ?? -24.26;
  const step = INDIAN_RAIL_METRICS.lhbCoachLengthM + INDIAN_RAIL_METRICS.coachGapM;
  const locoX = firstCoachX - step;

  const axlePositionsX = useMemo(() => {
    const list: number[] = standaloneCoach
      ? []
      : [
          locoX - 7.7,
          locoX - 6.2,
          locoX - 4.7,
          locoX + 4.7,
          locoX + 6.2,
          locoX + 7.7,
        ];
    coaches.forEach((c) => {
      const cx = standaloneCoach ? 0 : c.trackOffsetX;
      list.push(cx - 8.65, cx - 6.25, cx + 6.25, cx + 8.65);
    });
    return list;
  }, [coaches, locoX, standaloneCoach]);

  const gangwayPositions = useMemo(() => {
    if (standaloneCoach || coaches.length === 0) return [];
    const positions: number[] = [
      (locoX + INDIAN_RAIL_METRICS.locomotiveLengthM / 2 + (coaches[0]!.trackOffsetX - INDIAN_RAIL_METRICS.lhbCoachLengthM / 2)) / 2,
    ];
    for (let i = 0; i < coaches.length - 1; i += 1) {
      positions.push((coaches[i]!.trackOffsetX + coaches[i + 1]!.trackOffsetX) / 2);
    }
    return positions;
  }, [coaches, locoX, standaloneCoach]);

  return (
    <group name="indian_passenger_train">
      {!standaloneCoach && <IndianLocomotive positionX={locoX} />}
      <TrainWheelsets axlePositionsX={axlePositionsX} />
      {gangwayPositions.map((gx, idx) => (
        <CoachGangway key={idx} x={gx} index={idx} />
      ))}
      {coaches.map((coach, idx) => (
        <ModularCoach
          key={coach.id}
          coach={coach}
          isLastCoach={!standaloneCoach && idx === coaches.length - 1}
          interactive={interactive}
          forceCutaway={forceCutaway !== undefined ? forceCutaway : standaloneCoach ? true : undefined}
        />
      ))}
    </group>
  );
}
