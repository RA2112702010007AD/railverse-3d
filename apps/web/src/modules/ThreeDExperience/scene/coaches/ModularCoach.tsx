import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { INDIAN_RAIL_METRICS, type CoachSpecDTO } from '@railverse/shared';
import { useBookingStore } from '../../../../store/useBookingStore';
import { useCameraStore } from '../../../../store/useCameraStore';
import { createCurvedRoofGeometry } from '../geometryHelpers';
import { createCoachFlankTexture } from '../textures/proceduralTextures';
import { BerthCoachModule } from './BerthCoachModule';
import { ChairCoachModule } from './ChairCoachModule';

const AXLE_CENTER_Y = 0.965;
const FAN_POSITIONS_X = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];

function SpinningCeilingFans({ coachNumber }: { coachNumber: string }) {
  const rotorRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05) * 9.5;
    for (let i = 0; i < rotorRefs.current.length; i += 1) {
      const rotor = rotorRefs.current[i];
      if (rotor) {
        rotor.rotation.y += step;
      }
    }
  });

  return (
    <group name={`fans_${coachNumber}`}>
      {FAN_POSITIONS_X.map((fx, idx) => (
        <group key={fx} position={[fx, INDIAN_RAIL_METRICS.lhbRoofHeightM - 0.44, 0]}>
          {/* Cage guard + motor housing */}
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.12, 14]} />
            <meshStandardMaterial color="#E2E5E9" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Rotating 3-blade rotor */}
          <group
            ref={(el) => {
              rotorRefs.current[idx] = el;
            }}
            position={[0, -0.05, 0]}
          >
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle) => (
              <mesh key={angle} rotation={[0, angle, 0.12]}>
                <boxGeometry args={[0.36, 0.015, 0.06]} />
                <meshStandardMaterial color="#AEB6C2" metalness={0.75} roughness={0.3} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

export function ModularCoach({
  coach,
  isLastCoach = false,
  interactive = true,
  forceCutaway,
}: {
  coach: CoachSpecDTO;
  isLastCoach?: boolean;
  interactive?: boolean;
  forceCutaway?: boolean;
}) {
  const phase = useBookingStore((s) => s.phase);
  const roofCutawayLive = useCameraStore((s) => s.roofCutawayLive);
  const selectedClass = useBookingStore((s) => s.selectedClass);
  const hoveredClass = useBookingStore((s) => s.hoveredClass);
  const setHoveredClass = useBookingStore((s) => s.setHoveredClass);
  const enterClassSeatPicker = useBookingStore((s) => s.enterClassSeatPicker);

  const isCutaway =
    forceCutaway !== undefined
      ? forceCutaway
      : interactive && (roofCutawayLive || phase === 'overview' || phase === 'classIntro' || phase === 'seatPicker');
  const isOverview = interactive && phase === 'overview';
  const isSeatInteractive =
    interactive && phase === 'seatPicker' && selectedClass === coach.classCode;
  const isActiveClass =
    hoveredClass === coach.classCode ||
    (hoveredClass === null && selectedClass === coach.classCode);

  const L = INDIAN_RAIL_METRICS.lhbCoachLengthM;
  const W = INDIAN_RAIL_METRICS.lhbCoachWidthM;
  const floorY = INDIAN_RAIL_METRICS.lhbFloorHeightM;

  const roofGeo = useMemo(() => createCurvedRoofGeometry(L, W), [L, W]);
  const flankTexture = useMemo(
    () => createCoachFlankTexture(coach.coachNumber, coach.className),
    [coach.coachNumber, coach.className]
  );

  const isSleeper = coach.classCode === 'SL';
  const isChairClass = coach.classCode === 'CC' || coach.classCode === 'EC';

  return (
    <group
      name={`coach_${coach.coachNumber}`}
      position={[forceCutaway !== undefined ? 0 : coach.trackOffsetX, 0, 0]}
      onPointerOver={(e) => {
        if (!isOverview) return;
        e.stopPropagation();
        setHoveredClass(coach.classCode);
      }}
      onClick={(e) => {
        if (!isOverview) return;
        e.stopPropagation();
        enterClassSeatPicker(coach.classCode);
      }}
    >
      {/* Underframe Chassis & HVAC Underslung Pods */}
      <mesh name={`chassis_${coach.coachNumber}`} position={[0, floorY - 0.16, 0]} castShadow>
        <boxGeometry args={[L - 0.3, 0.24, W - 0.14]} />
        <meshStandardMaterial color="#1F2227" metalness={0.55} roughness={0.52} />
      </mesh>
      <mesh position={[0, floorY - 0.44, 0]} castShadow>
        <boxGeometry args={[6.4, 0.42, W - 0.6]} />
        <meshStandardMaterial color="#272B31" metalness={0.45} roughness={0.6} />
      </mesh>

      {/* Two FIAT LHB Bogie Frames */}
      {[-7.45, 7.45].map((bx, idx) => (
        <group key={bx} name={`bogie_${coach.coachNumber}_${idx + 1}`} position={[bx, 0, 0]}>
          <mesh position={[0, AXLE_CENTER_Y + 0.05, -1.04]} castShadow>
            <boxGeometry args={[3.35, 0.28, 0.18]} />
            <meshStandardMaterial color="#25282D" metalness={0.65} roughness={0.45} />
          </mesh>
          <mesh position={[0, AXLE_CENTER_Y + 0.05, 1.04]} castShadow>
            <boxGeometry args={[3.35, 0.28, 0.18]} />
            <meshStandardMaterial color="#25282D" metalness={0.65} roughness={0.45} />
          </mesh>
          <mesh position={[0, AXLE_CENTER_Y + 0.12, 0]}>
            <boxGeometry args={[1.1, 0.3, 2.05]} />
            <meshStandardMaterial color="#1B1D22" metalness={0.6} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Interior Floor & Aisle */}
      <mesh name={`aisle_${coach.coachNumber}`} position={[0, floorY, 0]} receiveShadow>
        <boxGeometry args={[L - 0.4, 0.09, W - 0.22]} />
        <meshStandardMaterial
          color={
            coach.classCode === 'CC'
              ? '#B69370'
              : coach.classCode === 'EC'
                ? '#EDE5D8'
                : coach.classCode === '1A'
                  ? '#572C1A'
                  : '#7C7872'
          }
          roughness={0.65}
        />
      </mesh>

      {/* Lower Exterior Flank Livery with Coach Number & Indian Railways Markings */}
      <mesh position={[0, floorY + 0.44, -W / 2 + 0.06]} castShadow>
        <boxGeometry args={[L, 0.88, 0.12]} />
        <meshStandardMaterial map={flankTexture} metalness={0.32} roughness={0.34} />
      </mesh>
      <mesh position={[0, floorY + 0.44, W / 2 - 0.06]} castShadow>
        <boxGeometry args={[L, 0.88, 0.12]} />
        <meshStandardMaterial map={flankTexture} metalness={0.32} roughness={0.34} />
      </mesh>

      {/* Vestibule Passenger Doors (4 corners) */}
      {[-L / 2 + 1.15, L / 2 - 1.15].map((dx) =>
        [-W / 2 + 0.05, W / 2 - 0.05].map((dz, sideIdx) => (
          <group
            key={`${dx}_${sideIdx}`}
            name={`door_${coach.coachNumber}_${dx < 0 ? 'L' : 'R'}_${sideIdx}`}
            position={[dx, floorY + 1.18, dz]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.96, 2.08, 0.09]} />
              <meshStandardMaterial color="#D8C393" metalness={0.42} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[0.38, 0.68, 0.1]} />
              <meshPhysicalMaterial color="#BBD2E4" transparent opacity={0.35} roughness={0.1} />
            </mesh>
            <mesh position={[0.42, -0.1, sideIdx === 0 ? -0.07 : 0.07]}>
              <cylinderGeometry args={[0.02, 0.02, 0.85, 8]} />
              <meshStandardMaterial color="#E5E7EB" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, -1.22, sideIdx === 0 ? -0.14 : 0.14]}>
              <boxGeometry args={[0.98, 0.06, 0.24]} />
              <meshStandardMaterial color="#3A3D42" metalness={0.7} roughness={0.4} />
            </mesh>
          </group>
        ))
      )}

      {/* End Bulkheads */}
      <mesh position={[-L / 2 + 0.1, floorY + 1.25, 0]} castShadow>
        <boxGeometry args={[0.2, 2.5, W - 0.1]} />
        <meshStandardMaterial color="#4A2A1A" roughness={0.55} />
      </mesh>
      <mesh position={[L / 2 - 0.1, floorY + 1.25, 0]} castShadow>
        <boxGeometry args={[0.2, 2.5, W - 0.1]} />
        <meshStandardMaterial color="#4A2A1A" roughness={0.55} />
      </mesh>

      {/* Overhead Luggage Racks (hidden in cutaway mode so top-down berth selection stays unobstructed) */}
      {!isCutaway && (
        <group name={`luggage_racks_${coach.coachNumber}`}>
          <mesh position={[0, floorY + 1.92, -W / 2 + 0.22]}>
            <boxGeometry args={[L - 3.6, 0.04, 0.42]} />
            <meshStandardMaterial color="#C8CDD2" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, floorY + 1.92, W / 2 - 0.22]}>
            <boxGeometry args={[L - 3.6, 0.04, 0.42]} />
            <meshStandardMaterial color="#C8CDD2" metalness={0.75} roughness={0.3} />
          </mesh>
          {[-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((bx) => (
            <group key={bx}>
              <mesh position={[bx, floorY + 1.88, -W / 2 + 0.18]}>
                <boxGeometry args={[0.04, 0.09, 0.36]} />
                <meshStandardMaterial color="#8F96A0" metalness={0.8} roughness={0.35} />
              </mesh>
              <mesh position={[bx, floorY + 1.88, W / 2 - 0.18]}>
                <boxGeometry args={[0.04, 0.09, 0.36]} />
                <meshStandardMaterial color="#8F96A0" metalness={0.8} roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Rear Train LV Tail Board & Marker Lamps on Last Coach */}
      {isLastCoach && (
        <group name="rear_tail_lamps" position={[L / 2 + 0.05, floorY + 1.1, 0]}>
          <mesh position={[0, 0, -0.8]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#FF2E2E" emissive="#FF1E1E" emissiveIntensity={3.0} />
          </mesh>
          <mesh position={[0, 0, 0.8]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#FF2E2E" emissive="#FF1E1E" emissiveIntensity={3.0} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[0.04, 0.45, 0.45]} />
            <meshStandardMaterial color="#EAB308" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* Interior Warm Aisle Lighting across compartments */}
      {[-6.5, 0, 6.5].map((lx) => (
        <pointLight
          key={lx}
          position={[lx, floorY + 2.05, 0]}
          intensity={1.35}
          distance={13}
          color="#FFE4BA"
        />
      ))}

      {/* Modular Class-Specific Interior */}
      {isChairClass ? (
        <ChairCoachModule coach={coach} isInteractive={isSeatInteractive} />
      ) : (
        <BerthCoachModule
          coach={coach}
          isInteractive={isSeatInteractive}
          isCutaway={isCutaway}
        />
      )}

      {/* Windows, Sleeper Grill Bars, Roof & Ceiling Fans (hidden in cutaway mode) */}
      {!isCutaway && (
        <group name={`roof_${coach.coachNumber}`}>
          {/* Upper wall header band */}
          <mesh position={[0, floorY + 2.15, -W / 2 + 0.07]} castShadow>
            <boxGeometry args={[L - 2.6, 0.42, 0.12]} />
            <meshStandardMaterial color="#ECEEF0" metalness={0.42} roughness={0.28} />
          </mesh>
          <mesh position={[0, floorY + 2.15, W / 2 - 0.07]} castShadow>
            <boxGeometry args={[L - 2.6, 0.42, 0.12]} />
            <meshStandardMaterial color="#ECEEF0" metalness={0.42} roughness={0.28} />
          </mesh>

          {/* Window Mullion Pillars & Warm Interior Draped Curtains */}
          {[-9.6, -7.2, -4.8, -1.8, 1.8, 4.8, 7.2, 9.6].map((mx) => (
            <group key={mx}>
              <mesh position={[mx, floorY + 1.42, -W / 2 + 0.07]} castShadow>
                <boxGeometry args={[0.26, 1.1, 0.14]} />
                <meshStandardMaterial color="#59321D" roughness={0.45} />
              </mesh>
              <mesh position={[mx, floorY + 1.42, W / 2 - 0.07]} castShadow>
                <boxGeometry args={[0.26, 1.1, 0.14]} />
                <meshStandardMaterial color="#59321D" roughness={0.45} />
              </mesh>
              {!isSleeper && (
                <>
                  <mesh position={[mx + 0.22, floorY + 1.42, -W / 2 + 0.14]}>
                    <boxGeometry args={[0.16, 1.02, 0.06]} />
                    <meshStandardMaterial
                      color={coach.classCode === 'EC' ? '#145345' : '#D8CBB8'}
                      roughness={0.85}
                    />
                  </mesh>
                  <mesh position={[mx + 0.22, floorY + 1.42, W / 2 - 0.14]}>
                    <boxGeometry args={[0.16, 1.02, 0.06]} />
                    <meshStandardMaterial
                      color={coach.classCode === 'EC' ? '#145345' : '#D8CBB8'}
                      roughness={0.85}
                    />
                  </mesh>
                </>
              )}
            </group>
          ))}

          {/* Windows: Sleeper Horizontal Safety Bars vs Sealed AC Panoramic Glass */}
          {isSleeper ? (
            <group name={`windows_${coach.coachNumber}_bars`}>
              {[1.18, 1.38, 1.58].map((barY) => (
                <group key={barY}>
                  <mesh position={[0, floorY + barY, -W / 2 + 0.07]}>
                    <boxGeometry args={[L - 3.0, 0.025, 0.03]} />
                    <meshStandardMaterial color="#C8CDD2" metalness={0.8} roughness={0.3} />
                  </mesh>
                  <mesh position={[0, floorY + barY, W / 2 - 0.07]}>
                    <boxGeometry args={[L - 3.0, 0.025, 0.03]} />
                    <meshStandardMaterial color="#C8CDD2" metalness={0.8} roughness={0.3} />
                  </mesh>
                </group>
              ))}
            </group>
          ) : (
            <group name={`windows_${coach.coachNumber}_glass`}>
              <mesh position={[0, floorY + 1.42, -W / 2 + 0.07]}>
                <boxGeometry args={[L - 3.0, 1.06, 0.03]} />
                <meshPhysicalMaterial
                  color="#FFF2DC"
                  transparent
                  opacity={0.14}
                  roughness={0.08}
                  metalness={0.1}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, floorY + 1.42, W / 2 - 0.07]}>
                <boxGeometry args={[L - 3.0, 1.06, 0.03]} />
                <meshPhysicalMaterial
                  color="#FFF2DC"
                  transparent
                  opacity={0.14}
                  roughness={0.08}
                  metalness={0.1}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}

          {/* Curved Barrel Roof Crown + HVAC Units (for AC coaches) */}
          <mesh geometry={roofGeo} position={[0, INDIAN_RAIL_METRICS.lhbRoofHeightM - 0.36, 0]} castShadow>
            <meshStandardMaterial color="#ECEEF0" metalness={0.48} roughness={0.25} />
          </mesh>
          {!isSleeper &&
            [-7.5, 7.5].map((hx) => (
              <mesh key={hx} position={[hx, INDIAN_RAIL_METRICS.lhbRoofHeightM + 0.08, 0]} castShadow>
                <boxGeometry args={[2.1, 0.2, 1.65]} />
                <meshStandardMaterial color="#D4D7DC" metalness={0.5} roughness={0.35} />
              </mesh>
            ))}

          {/* Ceiling Fans for Sleeper (SL) Coaches */}
          {isSleeper && <SpinningCeilingFans coachNumber={coach.coachNumber} />}

          {/* Warm Ceiling Disc Lights */}
          {[-7.5, -2.5, 2.5, 7.5].map((lx) => (
            <mesh key={lx} position={[lx, INDIAN_RAIL_METRICS.lhbRoofHeightM - 0.42, 0.55]}>
              <cylinderGeometry args={[0.22, 0.22, 0.05, 16]} />
              <meshStandardMaterial color="#FFF4DC" emissive="#FFD599" emissiveIntensity={1.6} />
            </mesh>
          ))}
        </group>
      )}

      {/* Overview Coach Highlight */}
      {isOverview && isActiveClass && (
        <mesh position={[0, floorY + 0.04, 0]}>
          <boxGeometry args={[L + 0.28, 0.06, W + 0.28]} />
          <meshBasicMaterial color={coach.accentHex} transparent opacity={0.28} />
        </mesh>
      )}
    </group>
  );
}
