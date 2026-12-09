import { useLayoutEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { CoachSpecDTO } from '@railverse/shared';
import * as THREE from 'three';
import { useBookingStore } from '../../../../store/useBookingStore';
import { createDiamondRunnerTexture } from '../textures/proceduralTextures';

export function ChairCoachModule({
  coach,
  isInteractive,
}: {
  coach: CoachSpecDTO;
  isInteractive: boolean;
}) {
  const hoveredBerth = useBookingStore((s) => s.hoveredBerth);
  const selectedBerth = useBookingStore((s) => s.selectedBerth);
  const setHoveredBerth = useBookingStore((s) => s.setHoveredBerth);
  const selectBerthPreference = useBookingStore((s) => s.selectBerthPreference);

  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const headrestRef = useRef<THREE.InstancedMesh>(null);
  const armrestsRef = useRef<THREE.InstancedMesh>(null);

  const runnerTexture = useMemo(() => createDiamondRunnerTexture(), []);
  const count = coach.berths.length;
  const isExec = coach.classCode === 'EC';

  useLayoutEffect(() => {
    if (
      !cushionRef.current ||
      !backrestRef.current ||
      !headrestRef.current ||
      !armrestsRef.current
    ) {
      return;
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const baseHex = isExec ? '#1E6F59' : '#D9CCBA';

    coach.berths.forEach((seat, idx) => {
      const [sx, sy, sz] = seat.localPosition;

      dummy.position.set(sx, sy + 0.24, sz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cushionRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx - 0.17, sy + 0.64, sz);
      dummy.rotation.set(0, 0, 0.14);
      dummy.updateMatrix();
      backrestRef.current!.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(sx - 0.15, sy + 0.88, sz);
      dummy.rotation.set(0, 0, 0.14);
      dummy.updateMatrix();
      headrestRef.current!.setMatrixAt(idx, dummy.matrix);

      const armOffset = isExec ? 0.31 : 0.2;
      dummy.position.set(sx + 0.02, sy + 0.44, sz - armOffset);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      armrestsRef.current!.setMatrixAt(idx * 2, dummy.matrix);

      dummy.position.set(sx + 0.02, sy + 0.44, sz + armOffset);
      dummy.updateMatrix();
      armrestsRef.current!.setMatrixAt(idx * 2 + 1, dummy.matrix);

      const isSelected = selectedBerth?.id === seat.id;
      const isHovered = hoveredBerth?.id === seat.id;

      // 4 distinct visual treatments: Unavailable | Demo Reserved | Selected (Emerald) | Available
      if (seat.status === 'UNAVAILABLE') {
        color.set('#26292E');
      } else if (seat.status === 'DEMO_RESERVED') {
        color.set('#6E4E46');
      } else if (isSelected || seat.status === 'SELECTED') {
        color.set('#10B981');
      } else if (isHovered) {
        color.set('#F0C76E');
      } else {
        color.set(baseHex);
      }

      cushionRef.current!.setColorAt(idx, color);
      backrestRef.current!.setColorAt(idx, color);
    });

    cushionRef.current.instanceMatrix.needsUpdate = true;
    backrestRef.current.instanceMatrix.needsUpdate = true;
    headrestRef.current.instanceMatrix.needsUpdate = true;
    armrestsRef.current.instanceMatrix.needsUpdate = true;
    if (cushionRef.current.instanceColor) cushionRef.current.instanceColor.needsUpdate = true;
    if (backrestRef.current.instanceColor) backrestRef.current.instanceColor.needsUpdate = true;
  }, [coach, hoveredBerth, selectedBerth, isExec]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!isInteractive || e.instanceId === undefined) return;
    e.stopPropagation();
    const seat = coach.berths[e.instanceId];
    if (!seat) return;
    document.body.style.cursor = seat.status === 'AVAILABLE' ? 'pointer' : 'not-allowed';
    setHoveredBerth(seat);
  };

  const handlePointerOut = () => {
    if (!isInteractive) return;
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive || e.instanceId === undefined) return;
    e.stopPropagation();
    const seat = coach.berths[e.instanceId];
    if (seat && seat.status === 'AVAILABLE') {
      selectBerthPreference(seat);
    }
  };

  const seatW = isExec ? 0.6 : 0.38;
  const selectedInThisCoach =
    selectedBerth && coach.berths.some((b) => b.id === selectedBerth.id)
      ? selectedBerth
      : null;

  return (
    <group name={`chair_interior_${coach.coachNumber}`}>
      {isExec && (
        <mesh position={[0, 1.32 + 0.052, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
          <planeGeometry args={[0.96, 21.0]} />
          <meshStandardMaterial map={runnerTexture} roughness={0.85} />
        </mesh>
      )}

      <instancedMesh
        ref={cushionRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onPointerOver={handlePointerOver}
        onPointerMove={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[0.48, 0.22, seatW]} />
        <meshStandardMaterial roughness={0.62} metalness={0.05} />
      </instancedMesh>

      <instancedMesh
        ref={backrestRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
        onPointerOver={handlePointerOver}
        onPointerMove={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <boxGeometry args={[0.15, 0.74, seatW]} />
        <meshStandardMaterial roughness={0.6} metalness={0.05} />
      </instancedMesh>

      {/* Emerald Glow Marker on Selected Seat */}
      {isInteractive && selectedInThisCoach && (
        <mesh
          name={`selected_marker_${selectedInThisCoach.code}`}
          position={[
            selectedInThisCoach.localPosition[0],
            selectedInThisCoach.localPosition[1] + 0.42,
            selectedInThisCoach.localPosition[2],
          ]}
        >
          <boxGeometry args={[0.52, 0.06, seatW + 0.1]} />
          <meshStandardMaterial
            color="#34D399"
            emissive="#10B981"
            emissiveIntensity={2.0}
            transparent
            opacity={0.75}
          />
        </mesh>
      )}

      <instancedMesh ref={headrestRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.13, 0.24, seatW * 0.8]} />
        <meshStandardMaterial color="#FAF7F0" roughness={0.72} />
      </instancedMesh>

      <instancedMesh ref={armrestsRef} args={[undefined, undefined, count * 2]}>
        <boxGeometry args={[0.38, 0.06, 0.05]} />
        <meshStandardMaterial color="#3A251B" roughness={0.45} />
      </instancedMesh>
    </group>
  );
}
