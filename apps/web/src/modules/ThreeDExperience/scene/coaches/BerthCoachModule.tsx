import { useLayoutEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { CoachSpecDTO } from '@railverse/shared';
import * as THREE from 'three';
import { useBookingStore } from '../../../../store/useBookingStore';

export function BerthCoachModule({
  coach,
  isInteractive,
  isCutaway,
}: {
  coach: CoachSpecDTO;
  isInteractive: boolean;
  isCutaway: boolean;
}) {
  const hoveredBerth = useBookingStore((s) => s.hoveredBerth);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const setHoveredBerth = useBookingStore((s) => s.setHoveredBerth);
  const selectBerthPreference = useBookingStore((s) => s.selectBerthPreference);

  const berthMeshRef = useRef<THREE.InstancedMesh>(null);
  const pillowMeshRef = useRef<THREE.InstancedMesh>(null);
  const readingLightsRef = useRef<THREE.InstancedMesh>(null);
  const laddersRef = useRef<THREE.InstancedMesh>(null);
  const curtainsRef = useRef<THREE.InstancedMesh>(null);

  const count = coach.berths.length;
  const isFirstAc = coach.classCode === '1A';
  const hasCurtains = coach.classCode === '1A' || coach.classCode === '2A';

  const partitionXs = useMemo(() => {
    if (isFirstAc) return [-10.0, -6.0, -2.0, 2.0, 6.0, 10.0];
    const bays = coach.classCode === '2A' ? 7 : 8;
    const startX = -8.6;
    const pitch = coach.classCode === '2A' ? 2.72 : 2.38;
    const list: number[] = [];
    for (let b = 0; b <= bays; b += 1) {
      list.push(Number((startX - pitch / 2 + b * pitch).toFixed(2)));
    }
    return list;
  }, [coach.classCode, isFirstAc]);

  const ladderBayPositions = useMemo(() => {
    const set = new Map<number, [number, number]>();
    coach.berths.forEach((b) => {
      const key = b.bayNumber ?? b.row;
      if (!set.has(key) && b.position !== 'SIDE_LOWER' && b.position !== 'SIDE_UPPER') {
        set.set(key, [b.localPosition[0] + 0.72, b.localPosition[2]]);
      }
    });
    return Array.from(set.values());
  }, [coach.berths]);

  useLayoutEffect(() => {
    if (!berthMeshRef.current || !pillowMeshRef.current || !readingLightsRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const baseHex =
      coach.classCode === '1A'
        ? '#1B5E50'
        : coach.classCode === '2A'
          ? '#1E5570'
          : coach.classCode === '3A'
            ? '#245882'
            : '#3D5D80';

    coach.berths.forEach((berth, idx) => {
      const [bx, by, bz] = berth.localPosition;
      const isSide = berth.position === 'SIDE_LOWER' || berth.position === 'SIDE_UPPER';

      dummy.position.set(bx, by + 0.16, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(isSide ? 1.82 : 0.64, 1, isSide ? 0.56 : 1.56);
      dummy.updateMatrix();
      berthMeshRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(isSide ? bx - 0.72 : bx, by + 0.28, isSide ? bz : bz - 0.56);
      dummy.scale.set(isSide ? 0.24 : 0.42, 1, isSide ? 0.36 : 0.24);
      dummy.updateMatrix();
      pillowMeshRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(
        isSide ? bx - 0.85 : bx,
        by + 0.48,
        isSide ? bz + 0.22 : bz - 0.76
      );
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      readingLightsRef.current!.setMatrixAt(idx, dummy.matrix);

      const isSelected = selectedBerth?.id === berth.id;
      const isHovered = hoveredBerth?.id === berth.id;

      // 4 distinct visual treatments: Unavailable | Demo Reserved | Selected (Emerald) | Available
      if (berth.status === 'UNAVAILABLE') {
        color.set('#26292E');
      } else if (berth.status === 'DEMO_RESERVED') {
        color.set('#6E4E46');
      } else if (isSelected || berth.status === 'SELECTED') {
        color.set('#10B981');
      } else if (isHovered) {
        color.set('#F0C76E');
      } else {
        color.set(baseHex);
      }

      berthMeshRef.current!.setColorAt(idx, color);
    });

    berthMeshRef.current.instanceMatrix.needsUpdate = true;
    pillowMeshRef.current.instanceMatrix.needsUpdate = true;
    readingLightsRef.current.instanceMatrix.needsUpdate = true;
    if (berthMeshRef.current.instanceColor) {
      berthMeshRef.current.instanceColor.needsUpdate = true;
    }

    if (laddersRef.current) {
      ladderBayPositions.forEach(([lx, lz], i) => {
        dummy.position.set(lx, 1.32 + 0.92, lz + 0.52);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        laddersRef.current!.setMatrixAt(i, dummy.matrix);
      });
      laddersRef.current.instanceMatrix.needsUpdate = true;
    }

    if (curtainsRef.current && hasCurtains) {
      partitionXs.forEach((px, i) => {
        dummy.position.set(px + 0.22, 1.32 + 1.05, 0.32);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        curtainsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      curtainsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [coach, hoveredBerth, selectedBerth, ladderBayPositions, partitionXs, hasCurtains]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!isInteractive || e.instanceId === undefined) return;
    e.stopPropagation();
    const berth = coach.berths[e.instanceId];
    if (!berth) return;
    document.body.style.cursor = berth.status === 'AVAILABLE' ? 'pointer' : 'not-allowed';
    setHoveredBerth(berth);
  };

  const handlePointerOut = () => {
    if (!isInteractive) return;
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive || e.instanceId === undefined) return;
    e.stopPropagation();
    const berth = coach.berths[e.instanceId];
    if (berth && berth.status === 'AVAILABLE') {
      selectBerthPreference(berth);
    }
  };

  const selectedInThisCoach =
    selectedBerth && coach.berths.some((b) => b.id === selectedBerth.id)
      ? selectedBerth
      : null;

  return (
    <group name={`berth_interior_${coach.coachNumber}`}>
      <instancedMesh
        ref={berthMeshRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onPointerOver={handlePointerOver}
        onPointerMove={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[1, 0.14, 1]} />
        <meshStandardMaterial roughness={0.68} metalness={0.05} />
      </instancedMesh>

      {/* Emerald Glow Marker on Selected Berth */}
      {isCutaway && selectedInThisCoach && (
        <mesh
          name={`selected_marker_${selectedInThisCoach.code}`}
          position={[
            selectedInThisCoach.localPosition[0],
            selectedInThisCoach.localPosition[1] + 0.34,
            selectedInThisCoach.localPosition[2],
          ]}
        >
          <boxGeometry args={[0.72, 0.05, 0.72]} />
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={2.0}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      <instancedMesh ref={pillowMeshRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[1, 0.1, 1]} />
        <meshStandardMaterial color="#F2EFE8" roughness={0.75} />
      </instancedMesh>

      <instancedMesh ref={readingLightsRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[0.045, 8, 8]} />
        <meshStandardMaterial color="#FFF3D1" emissive="#FFCC70" emissiveIntensity={1.8} />
      </instancedMesh>

      <instancedMesh
        ref={laddersRef}
        args={[undefined, undefined, Math.max(1, ladderBayPositions.length)]}
      >
        <boxGeometry args={[0.06, 1.75, 0.32]} />
        <meshStandardMaterial color="#C8CDD4" metalness={0.85} roughness={0.25} />
      </instancedMesh>

      {hasCurtains && (
        <instancedMesh
          ref={curtainsRef}
          args={[undefined, undefined, Math.max(1, partitionXs.length)]}
        >
          <boxGeometry args={[0.12, 1.85, 0.42]} />
          <meshStandardMaterial color={isFirstAc ? '#6B1F28' : '#7E2B34'} roughness={0.88} />
        </instancedMesh>
      )}

      <group name={`partitions_${coach.coachNumber}`}>
        {partitionXs.map((px, idx) => (
          <mesh
            key={idx}
            position={[px, 1.32 + (isCutaway ? 0.95 : 1.15), -0.34]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.09, isCutaway ? 1.9 : 2.3, 2.25]} />
            <meshStandardMaterial color={isFirstAc ? '#6B3E26' : '#C8C3B8'} roughness={0.55} />
          </mesh>
        ))}

        {isFirstAc && (
          <mesh position={[0, 1.32 + (isCutaway ? 0.95 : 1.15), 0.78]} castShadow>
            <boxGeometry args={[20.2, isCutaway ? 1.9 : 2.3, 0.08]} />
            <meshStandardMaterial color="#7B4B2F" roughness={0.52} />
          </mesh>
        )}
      </group>
    </group>
  );
}
