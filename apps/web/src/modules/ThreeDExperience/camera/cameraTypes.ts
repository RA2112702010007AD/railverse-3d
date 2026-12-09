import type { BerthDTO, CoachSpecDTO, TrainSummaryDTO } from '@railverse/shared';
import { INDIAN_RAIL_METRICS } from '@railverse/shared';

export type CameraState =
  | 'LANDING_CAMERA'
  | 'TRAIN_OVERVIEW_CAMERA'
  | 'COACH_CAMERA'
  | 'CUTAWAY_CAMERA'
  | 'BERTH_CAMERA'
  | 'INTERIOR_CAMERA'
  | 'CABIN_CAMERA';

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  roofCutaway: boolean;
  hideOhe: boolean;
}

export interface CameraPoseContext {
  train: TrainSummaryDTO | null;
  coach: CoachSpecDTO | null;
  berth: BerthDTO | null;
}

function resolveBayCenterX(ctx: CameraPoseContext): number {
  const bx = ctx.berth?.localPosition[0] ?? 0;
  if (!ctx.coach || ctx.berth?.bayNumber === undefined) {
    return Math.max(-9.0, Math.min(9.0, bx));
  }
  const mates = ctx.coach.berths.filter(
    (b) =>
      b.bayNumber === ctx.berth?.bayNumber &&
      b.position !== 'SIDE_LOWER' &&
      b.position !== 'SIDE_UPPER'
  );
  if (mates.length === 0) {
    return Math.max(-9.0, Math.min(9.0, bx));
  }
  const avgX = mates.reduce((acc, b) => acc + b.localPosition[0], 0) / mates.length;
  return Math.max(-9.0, Math.min(9.0, avgX));
}

/**
 * Exterior & interior vestibule doorway waypoints for physical coach entry animation.
 */
export function resolveDoorwayWaypoints(ctx: CameraPoseContext): {
  exteriorApproach: CameraPose;
  vestibuleThreshold: CameraPose;
  aisleEntry: CameraPose;
} {
  const coachX = ctx.coach?.trackOffsetX ?? 0;
  const floorY = INDIAN_RAIL_METRICS.lhbFloorHeightM;
  const berthX = ctx.berth?.localPosition[0] ?? 0;
  const bayCenterX = resolveBayCenterX(ctx);
  // Choose nearest end vestibule doorway (-11.1m or +11.1m relative to coach center)
  const doorLocalX = berthX <= 0 ? -11.1 : 11.1;
  const walkDir = berthX <= 0 ? 1 : -1;
  const eyeY = floorY + 1.48;
  const isChair = ctx.coach?.classCode === 'CC' || ctx.coach?.classCode === 'EC';
  const aisleZ = isChair ? 0.0 : ctx.coach?.classCode === '1A' ? 1.05 : 0.82;

  return {
    exteriorApproach: {
      position: [coachX + doorLocalX, eyeY + 0.06, 3.2],
      target: [coachX + doorLocalX, eyeY, aisleZ],
      fov: 46,
      roofCutaway: false,
      hideOhe: false,
    },
    vestibuleThreshold: {
      position: [coachX + doorLocalX, eyeY, aisleZ],
      target: [coachX + doorLocalX + walkDir * 7, eyeY - 0.04, aisleZ],
      fov: 50,
      roofCutaway: false,
      hideOhe: false,
    },
    aisleEntry: {
      position: [coachX + bayCenterX - walkDir * 0.9, eyeY, aisleZ],
      target: [coachX + bayCenterX, eyeY - 0.06, ctx.berth?.localPosition[2] ?? -0.5],
      fov: 52,
      roofCutaway: false,
      hideOhe: false,
    },
  };
}

/**
 * Pure real-metre pose solver for every CameraState.
 * Uses small non-zero Z offsets on top-down nadir states to preserve camera up-vector orientation.
 */
export function resolveCameraPose(
  state: CameraState,
  ctx: CameraPoseContext
): CameraPose {
  const coaches = ctx.train?.coaches ?? [];
  const count = coaches.length;
  const centerX =
    count > 0
      ? (coaches[0]!.trackOffsetX + coaches[count - 1]!.trackOffsetX) / 2
      : 0;
  const coachX = ctx.coach?.trackOffsetX ?? centerX;
  const floorY = INDIAN_RAIL_METRICS.lhbFloorHeightM;

  switch (state) {
    case 'LANDING_CAMERA':
      return {
        position: [centerX - 30, 4.8, 23],
        target: [centerX - 4, 2.0, 0],
        fov: 38,
        roofCutaway: false,
        hideOhe: false,
      };

    case 'TRAIN_OVERVIEW_CAMERA':
      return {
        position: [centerX, count > 3 ? 68 : 48, 0.08],
        target: [centerX, 1.5, 0],
        fov: 38,
        roofCutaway: true,
        hideOhe: true,
      };

    case 'COACH_CAMERA':
      return {
        position: [coachX - 11.5, 9.2, 14.5],
        target: [coachX, 2.1, 0],
        fov: 38,
        roofCutaway: true,
        hideOhe: true,
      };

    case 'CUTAWAY_CAMERA':
      return {
        position: [coachX, 17.2, 0.06],
        target: [coachX, 1.4, 0],
        fov: 38,
        roofCutaway: true,
        hideOhe: true,
      };

    case 'BERTH_CAMERA': {
      const [bx, by, bz] = ctx.berth?.localPosition ?? [0, floorY, -0.6];
      const clampedZ = Math.max(-1.1, Math.min(1.1, bz));
      return {
        position: [coachX + bx, by + 5.2, clampedZ + 1.8],
        target: [coachX + bx, by + 0.35, clampedZ],
        fov: 38,
        roofCutaway: true,
        hideOhe: true,
      };
    }

    case 'INTERIOR_CAMERA': {
      const [bx, by, bz] = ctx.berth?.localPosition ?? [0, floorY, -0.6];
      const bayCenterX = resolveBayCenterX(ctx);
      const isChair = ctx.coach?.classCode === 'CC' || ctx.coach?.classCode === 'EC';
      const isSouth = ctx.berth?.windowSide === 'SOUTH' || bz > 0;

      if (isChair) {
        // Seated eye-level diagonal framing: shows plush seats, ceiling domes, curtains, and sunset window
        const camX = Math.max(-9.6, Math.min(8.2, bx - 1.55));
        const eyeY = floorY + 1.08;
        const eyeZ = isSouth ? -0.28 : 0.28;
        return {
          position: [coachX + camX, eyeY, eyeZ],
          target: [coachX + camX + 3.4, eyeY - 0.02, isSouth ? 3.8 : -3.8],
          fov: 52,
          roofCutaway: false,
          hideOhe: false,
        };
      }

      const clampedX = Math.max(-9.0, Math.min(9.0, bayCenterX));
      // Passenger standing/seated eye height comfortably below luggage racks & fans so berths + window panorama remain unobstructed
      const eyeY = Math.max(floorY + 1.36, Math.min(floorY + 1.56, by + 0.35));
      const eyeZ = isSouth ? 0.25 : 0.62;
      const lookZ = isSouth ? 10.5 : -10.5;
      const targetX = bayCenterX + (bx - bayCenterX) * 0.22;

      return {
        position: [coachX + clampedX, eyeY, eyeZ],
        target: [coachX + targetX, eyeY - 0.04, lookZ],
        fov: 54,
        roofCutaway: false,
        hideOhe: false,
      };
    }

    case 'CABIN_CAMERA': {
      const [bx, by, bz] = ctx.berth?.localPosition ?? [0, floorY, -0.35];
      const bayCenterX = resolveBayCenterX(ctx);
      const isChair = ctx.coach?.classCode === 'CC' || ctx.coach?.classCode === 'EC';
      const isSouth = ctx.berth?.windowSide === 'SOUTH' || bz > 0;
      const camX = isChair ? Math.max(-9.0, Math.min(9.0, bx - 0.65)) : bayCenterX;
      const camY = Math.max(floorY + 0.95, Math.min(floorY + 1.72, by + 0.24));
      return {
        position: [coachX + camX, camY, isSouth ? 0.08 : 0.26],
        target: [coachX + bx, by + 0.16, bz],
        fov: 52,
        roofCutaway: false,
        hideOhe: false,
      };
    }
  }
}
