import { create } from 'zustand';
import type { CameraState } from '../modules/ThreeDExperience/camera/cameraTypes';

interface CameraStoreState {
  cameraState: CameraState;
  targetCameraState: CameraState;
  isTransitioning: boolean;
  transitionLabel: string;
  roofCutawayLive: boolean;
  hideOheLive: boolean;
  transitionRequestId: number;

  transitionTo: (next: CameraState, label?: string) => void;
  setRoofCutawayLive: (cutaway: boolean) => void;
  setHideOheLive: (hide: boolean) => void;
  markTransitionComplete: (arrivedState: CameraState) => void;
  resetCamera: () => void;
}

const DEFAULT_LABELS: Record<CameraState, string> = {
  LANDING_CAMERA: 'Aerial Establishing View',
  TRAIN_OVERVIEW_CAMERA: 'Moving to Train Overview',
  COACH_CAMERA: 'Approaching Selected Coach',
  CUTAWAY_CAMERA: 'Opening Overhead Cutaway',
  BERTH_CAMERA: 'Focusing on Selected Berth',
  INTERIOR_CAMERA: 'Entering Passenger Interior',
  CABIN_CAMERA: 'Entering Compartment View',
};

export const useCameraStore = create<CameraStoreState>((set) => ({
  cameraState: 'LANDING_CAMERA',
  targetCameraState: 'LANDING_CAMERA',
  isTransitioning: false,
  transitionLabel: '',
  roofCutawayLive: false,
  hideOheLive: false,
  transitionRequestId: 0,

  transitionTo: (next, label) =>
    set((s) => ({
      targetCameraState: next,
      isTransitioning: true,
      transitionLabel: label ?? DEFAULT_LABELS[next],
      transitionRequestId: s.transitionRequestId + 1,
    })),

  setRoofCutawayLive: (roofCutawayLive) => set({ roofCutawayLive }),

  setHideOheLive: (hideOheLive) => set({ hideOheLive }),

  markTransitionComplete: (arrivedState) =>
    set({
      cameraState: arrivedState,
      targetCameraState: arrivedState,
      isTransitioning: false,
      transitionLabel: '',
    }),

  resetCamera: () =>
    set({
      cameraState: 'LANDING_CAMERA',
      targetCameraState: 'LANDING_CAMERA',
      isTransitioning: false,
      transitionLabel: '',
      roofCutawayLive: false,
      hideOheLive: false,
      transitionRequestId: 0,
    }),
}));
