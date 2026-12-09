import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { useBookingStore } from '../../../store/useBookingStore';
import { useCameraStore } from '../../../store/useCameraStore';
import {
  resolveCameraPose,
  resolveDoorwayWaypoints,
  type CameraPose,
  type CameraState,
} from './cameraTypes';

gsap.ticker.lagSmoothing(0);

export function CameraStateManager() {
  const { camera, gl } = useThree();
  const perspectiveCam = camera as THREE.PerspectiveCamera;

  const targetCameraState = useCameraStore((s) => s.targetCameraState);
  const transitionRequestId = useCameraStore((s) => s.transitionRequestId);
  const cameraState = useCameraStore((s) => s.cameraState);
  const isTransitioning = useCameraStore((s) => s.isTransitioning);

  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const lookTargetRef = useRef(new THREE.Vector3(-6, 2.0, 0));

  // Constrained 250° horizontal + vertical look-around state with inertial damping
  const yawTargetRef = useRef(0);
  const pitchTargetRef = useRef(0);
  const yawCurrentRef = useRef(0);
  const pitchCurrentRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastYRef = useRef(0);

  // Initialize camera once at LANDING_CAMERA
  useEffect(() => {
    const booking = useBookingStore.getState();
    const pose = resolveCameraPose('LANDING_CAMERA', {
      train: booking.train,
      coach: booking.getActiveCoach(),
      berth: booking.selectedBerth,
    });
    perspectiveCam.position.set(...pose.position);
    lookTargetRef.current.set(...pose.target);
    perspectiveCam.fov = pose.fov;
    perspectiveCam.updateProjectionMatrix();
    perspectiveCam.lookAt(lookTargetRef.current);
  }, [perspectiveCam]);

  // Mouse & Touch exploration handlers for INTERIOR_CAMERA / CABIN_CAMERA
  useEffect(() => {
    const dom = gl.domElement;
    dom.style.touchAction = 'none';

    const canExplore = () => {
      const camStore = useCameraStore.getState();
      const bookStore = useBookingStore.getState();
      return (
        !camStore.isTransitioning &&
        (camStore.cameraState === 'INTERIOR_CAMERA' ||
          camStore.cameraState === 'CABIN_CAMERA') &&
        (bookStore.phase === 'interior' || bookStore.phase === 'ticket')
      );
    };

    const startDrag = (x: number, y: number) => {
      if (!canExplore()) return;
      isDraggingRef.current = true;
      lastXRef.current = x;
      lastYRef.current = y;
    };

    const moveDrag = (x: number, y: number) => {
      if (!isDraggingRef.current || !canExplore()) return;
      const dx = x - lastXRef.current;
      const dy = y - lastYRef.current;
      lastXRef.current = x;
      lastYRef.current = y;

      const maxYaw = THREE.MathUtils.degToRad(125); // 250° horizontal arc
      const minPitch = THREE.MathUtils.degToRad(-24);
      const maxPitch = THREE.MathUtils.degToRad(32);

      yawTargetRef.current = THREE.MathUtils.clamp(
        yawTargetRef.current - dx * 0.0045,
        -maxYaw,
        maxYaw
      );
      pitchTargetRef.current = THREE.MathUtils.clamp(
        pitchTargetRef.current - dy * 0.0035,
        minPitch,
        maxPitch
      );
    };

    const endDrag = () => {
      isDraggingRef.current = false;
    };

    const onPointerDown = (e: PointerEvent) => startDrag(e.clientX, e.clientY);
    const onPointerMove = (e: PointerEvent) => moveDrag(e.clientX, e.clientY);
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) startDrag(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) moveDrag(t.clientX, t.clientY);
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', endDrag);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', endDrag);
    };
  }, [gl]);

  // Execute non-overlapping, safely interruptible GSAP timelines
  useEffect(() => {
    if (transitionRequestId === 0) return;

    if (activeTimelineRef.current) {
      activeTimelineRef.current.kill();
      activeTimelineRef.current = null;
    }

    const booking = useBookingStore.getState();
    const camStore = useCameraStore.getState();
    const fromState: CameraState = camStore.cameraState;

    const ctx = {
      train: booking.train,
      coach: booking.getActiveCoach(),
      berth: booking.selectedBerth,
    };

    const tweenPoseObj = (
      tl: gsap.core.Timeline,
      pose: CameraPose,
      duration: number,
      ease: string,
      trackRoofThreshold = false
    ) => {
      const fovProxy = { fov: perspectiveCam.fov };

      tl.to(perspectiveCam.position, {
        x: pose.position[0],
        y: pose.position[1],
        z: pose.position[2],
        duration,
        ease,
        onUpdate: () => {
          if (trackRoofThreshold) {
            const aboveRoof = perspectiveCam.position.y > 2.85;
            const wantsCutaway = pose.roofCutaway || aboveRoof;
            if (useCameraStore.getState().roofCutawayLive !== wantsCutaway) {
              useCameraStore.getState().setRoofCutawayLive(wantsCutaway);
            }
          }
        },
      });
      tl.to(
        lookTargetRef.current,
        {
          x: pose.target[0],
          y: pose.target[1],
          z: pose.target[2],
          duration,
          ease,
        },
        '<'
      );
      tl.to(
        fovProxy,
        {
          fov: pose.fov,
          duration,
          ease,
          onUpdate: () => {
            perspectiveCam.fov = fovProxy.fov;
            perspectiveCam.updateProjectionMatrix();
          },
        },
        '<'
      );
    };

    const tweenState = (
      tl: gsap.core.Timeline,
      state: CameraState,
      duration: number,
      ease: string
    ) => {
      tweenPoseObj(
        tl,
        resolveCameraPose(state, ctx),
        duration,
        ease,
        state !== 'LANDING_CAMERA'
      );
    };

    const tl = gsap.timeline({
      onComplete: () => {
        activeTimelineRef.current = null;
        const finalPose = resolveCameraPose(targetCameraState, ctx);
        useCameraStore.getState().setRoofCutawayLive(finalPose.roofCutaway);
        useCameraStore.getState().setHideOheLive(finalPose.hideOhe);
        useCameraStore.getState().markTransitionComplete(targetCameraState);

        const bookState = useBookingStore.getState();
        if (targetCameraState === 'TRAIN_OVERVIEW_CAMERA' && bookState.phase === 'establishing') {
          bookState.setPhase('overview');
        } else if (targetCameraState === 'CUTAWAY_CAMERA') {
          bookState.setPhase('seatPicker');
        } else if (
          (targetCameraState === 'INTERIOR_CAMERA' || targetCameraState === 'CABIN_CAMERA') &&
          bookState.phase === 'diving'
        ) {
          bookState.setPhase(bookState.postDivePhase);
        }
      },
    });

    activeTimelineRef.current = tl;

    yawTargetRef.current = 0;
    pitchTargetRef.current = 0;
    yawCurrentRef.current = 0;
    pitchCurrentRef.current = 0;

    // Animation A: LANDING_CAMERA -> TRAIN_OVERVIEW_CAMERA
    if (fromState === 'LANDING_CAMERA' && targetCameraState === 'TRAIN_OVERVIEW_CAMERA') {
      useCameraStore.getState().setHideOheLive(true);
      tweenState(tl, 'TRAIN_OVERVIEW_CAMERA', 1.4, 'power3.inOut');
    }
    // Animation B + C: TRAIN_OVERVIEW_CAMERA -> COACH_CAMERA -> CUTAWAY_CAMERA
    else if (targetCameraState === 'CUTAWAY_CAMERA' && fromState === 'TRAIN_OVERVIEW_CAMERA') {
      useCameraStore.getState().setHideOheLive(true);
      useCameraStore.getState().setRoofCutawayLive(true);
      tweenState(tl, 'COACH_CAMERA', 0.72, 'power2.inOut');
      tl.call(() => {
        useCameraStore.setState({ cameraState: 'COACH_CAMERA', transitionLabel: 'Opening Overhead Cutaway' });
      });
      tweenState(tl, 'CUTAWAY_CAMERA', 0.72, 'power3.inOut');
    }
    // Animation G (Return): INTERIOR / CABIN -> BERTH_CAMERA -> CUTAWAY_CAMERA
    else if (
      targetCameraState === 'CUTAWAY_CAMERA' &&
      (fromState === 'INTERIOR_CAMERA' || fromState === 'CABIN_CAMERA' || fromState === 'BERTH_CAMERA')
    ) {
      useCameraStore.getState().setHideOheLive(true);
      tweenState(tl, 'BERTH_CAMERA', 0.65, 'power2.inOut');
      tl.call(() => {
        useCameraStore.getState().setRoofCutawayLive(true);
        useCameraStore.setState({ cameraState: 'BERTH_CAMERA', transitionLabel: 'Returning to Overhead Cutaway' });
      });
      tweenState(tl, 'CUTAWAY_CAMERA', 0.7, 'power3.out');
    }
    // Animation E (Physical Coach Doorway Entry): BERTH_CAMERA / CUTAWAY_CAMERA -> Doorway -> Aisle -> INTERIOR / CABIN
    else if (
      (targetCameraState === 'INTERIOR_CAMERA' || targetCameraState === 'CABIN_CAMERA') &&
      (fromState === 'BERTH_CAMERA' || fromState === 'CUTAWAY_CAMERA' || fromState === 'COACH_CAMERA')
    ) {
      const waypoints = resolveDoorwayWaypoints(ctx);
      useCameraStore.getState().setHideOheLive(false);
      useCameraStore.getState().setRoofCutawayLive(false);

      // 1. Approach outside coach doorway
      tweenPoseObj(tl, waypoints.exteriorApproach, 0.68, 'power2.inOut', false);
      tl.call(() => {
        useCameraStore.setState({ transitionLabel: 'Entering Coach Doorway' });
      });
      // 2. Glide smoothly through doorway into vestibule aisle
      tweenPoseObj(tl, waypoints.vestibuleThreshold, 0.5, 'power2.inOut', false);
      tl.call(() => {
        useCameraStore.setState({ transitionLabel: 'Walking to Selected Berth' });
      });
      // 3. Walk down aisle & settle at passenger eye level facing selected berth & window
      tweenPoseObj(tl, waypoints.aisleEntry, 0.55, 'power2.inOut', false);
      tweenPoseObj(tl, resolveCameraPose(targetCameraState, ctx), 0.6, 'power3.out', false);
    }
    // Direct smooth transitions between any two states
    else {
      if (targetCameraState === 'LANDING_CAMERA') {
        useCameraStore.getState().setRoofCutawayLive(false);
        useCameraStore.getState().setHideOheLive(false);
      } else if (
        targetCameraState === 'TRAIN_OVERVIEW_CAMERA' ||
        targetCameraState === 'COACH_CAMERA' ||
        targetCameraState === 'CUTAWAY_CAMERA' ||
        targetCameraState === 'BERTH_CAMERA'
      ) {
        useCameraStore.getState().setRoofCutawayLive(true);
        useCameraStore.getState().setHideOheLive(true);
      }
      tweenState(tl, targetCameraState, 0.9, 'power3.inOut');
    }

    return () => {
      if (activeTimelineRef.current === tl) {
        tl.kill();
        activeTimelineRef.current = null;
      }
    };
  }, [transitionRequestId, targetCameraState, perspectiveCam]);

  // Frame loop: inertial look-around + subtle rolling train suspension micro-motion
  useFrame((state, delta) => {
    const insideCoach =
      !isTransitioning &&
      (cameraState === 'INTERIOR_CAMERA' || cameraState === 'CABIN_CAMERA');

    if (insideCoach) {
      const damp = 1 - Math.exp(-10 * Math.min(delta, 0.05));
      yawCurrentRef.current = THREE.MathUtils.lerp(yawCurrentRef.current, yawTargetRef.current, damp);
      pitchCurrentRef.current = THREE.MathUtils.lerp(pitchCurrentRef.current, pitchTargetRef.current, damp);

      const booking = useBookingStore.getState();
      const pose = resolveCameraPose(cameraState, {
        train: booking.train,
        coach: booking.getActiveCoach(),
        berth: booking.selectedBerth,
      });

      // Subtle living rail-joint micro-sway so interior feels in motion rather than frozen static
      const t = state.clock.getElapsedTime();
      const railBounceY = Math.sin(t * 2.8) * 0.004 + Math.sin(t * 5.6) * 0.0018;
      const swayZ = Math.cos(t * 1.4) * 0.003;

      perspectiveCam.position.set(
        pose.position[0],
        pose.position[1] + railBounceY,
        pose.position[2] + swayZ
      );

      const baseDir = new THREE.Vector3(
        pose.target[0] - pose.position[0],
        pose.target[1] - pose.position[1],
        pose.target[2] - pose.position[2]
      );
      const baseYaw = Math.atan2(baseDir.z, baseDir.x);
      const basePitch = Math.atan2(
        baseDir.y,
        Math.hypot(baseDir.x, baseDir.z)
      );

      const yaw = baseYaw + yawCurrentRef.current;
      const pitch = THREE.MathUtils.clamp(
        basePitch + pitchCurrentRef.current,
        THREE.MathUtils.degToRad(-30),
        THREE.MathUtils.degToRad(36)
      );

      lookTargetRef.current.set(
        pose.position[0] + Math.cos(yaw) * Math.cos(pitch) * 10,
        pose.position[1] + Math.sin(pitch) * 10,
        pose.position[2] + Math.sin(yaw) * Math.cos(pitch) * 10
      );
    }

    perspectiveCam.lookAt(lookTargetRef.current);
  });

  return null;
}
