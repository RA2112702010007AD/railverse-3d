import { describe, expect, it } from 'vitest';
import { INDIAN_RAIL_METRICS, type CoachSpecDTO } from '@railverse/shared';
import { resolveCameraPose, type CameraState } from '../modules/ThreeDExperience/camera/cameraTypes';
import { useCameraStore } from '../store/useCameraStore';

const mockCoach: CoachSpecDTO = {
  id: 'c-ec',
  coachNumber: 'E1',
  classCode: 'EC',
  className: 'Executive Chair Car',
  displaySubtitle: 'Choose your armchair',
  layoutLabel: '34 armchairs',
  perkLabel: 'Window',
  fareInr: 6450,
  fareUnitLabel: 'per guest',
  totalUnits: 34,
  availableUnits: 31,
  trackOffsetX: 0,
  accentHex: '#1F7A63',
  isIllustrativeLayout: true,
  layoutSourceLabel: 'Illustrative',
  interiorCameraDefault: { position: [0, 2.35, -0.5], lookAt: [0, 2.35, -12] },
  berths: [],
};

describe('Central Camera State Manager', () => {
  it('resolves valid poses for all 7 camera states and clamps interior camera inside coach walls', () => {
    const states: CameraState[] = [
      'LANDING_CAMERA',
      'TRAIN_OVERVIEW_CAMERA',
      'COACH_CAMERA',
      'CUTAWAY_CAMERA',
      'BERTH_CAMERA',
      'INTERIOR_CAMERA',
      'CABIN_CAMERA',
    ];

    for (const s of states) {
      const pose = resolveCameraPose(s, {
        train: null,
        coach: mockCoach,
        berth: {
          id: 'b-10a',
          code: '10A',
          berthNumber: 19,
          row: 10,
          column: 0,
          position: 'WINDOW',
          status: 'AVAILABLE',
          fareInr: 6450,
          localPosition: [1.1, INDIAN_RAIL_METRICS.lhbFloorHeightM, -1.08],
          cameraEyePosition: [1.1, 2.37, -2.5], // Intentionally out-of-bounds to verify clamping
          cameraLookAt: [1.1, 2.32, -12],
          windowSide: 'NORTH',
        },
      });

      expect(pose.position.every(Number.isFinite)).toBe(true);
      expect(pose.target.every(Number.isFinite)).toBe(true);
      if (s === 'INTERIOR_CAMERA' || s === 'CABIN_CAMERA') {
        expect(Math.abs(pose.position[2])).toBeLessThanOrEqual(1.15);
      }
    }
  });

  it('tracks interrupted transitions via incrementing request IDs', () => {
    const store = useCameraStore.getState();
    store.resetCamera();

    store.transitionTo('TRAIN_OVERVIEW_CAMERA');
    const firstId = useCameraStore.getState().transitionRequestId;
    expect(useCameraStore.getState().isTransitioning).toBe(true);

    // Interrupt mid-transition with a new target
    store.transitionTo('CUTAWAY_CAMERA');
    const secondId = useCameraStore.getState().transitionRequestId;
    expect(secondId).toBe(firstId + 1);
    expect(useCameraStore.getState().targetCameraState).toBe('CUTAWAY_CAMERA');

    store.markTransitionComplete('CUTAWAY_CAMERA');
    expect(useCameraStore.getState().isTransitioning).toBe(false);
    expect(useCameraStore.getState().cameraState).toBe('CUTAWAY_CAMERA');
  });
});
