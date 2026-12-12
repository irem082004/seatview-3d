import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { OVERVIEW_CAMERA, SeatData, ViewMode } from '../../data/venueLayout';

interface CameraRigProps {
  viewMode: ViewMode;
  selectedSeat: SeatData | null;
}

const OVERVIEW_POS = new THREE.Vector3(...OVERVIEW_CAMERA.position);
const OVERVIEW_TARGET = new THREE.Vector3(...OVERVIEW_CAMERA.target);

const MAX_YAW = 0.84; // ~48 deg left/right head turn
const MIN_PITCH = -0.44; // look down comfortably at balcony railing & orchestra
const MAX_PITCH = 0.42; // look up comfortably at ceiling canopy / upper stage

export function CameraRig({ viewMode, selectedSeat }: CameraRigProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const transitioningToOverview = useRef(false);
  const prevViewMode = useRef<ViewMode>(viewMode);

  // POV head-look offsets (mouse/touch drag)
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const currentYawRef = useRef(0);
  const currentPitchRef = useRef(0);

  // Reusable math objects (zero per-frame allocations)
  const desiredPos = useRef(new THREE.Vector3());
  const baseDir = useRef(new THREE.Vector3());
  const targetEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const targetQuat = useRef(new THREE.Quaternion());
  const seatEyeVec = useRef(new THREE.Vector3());
  const seatLookVec = useRef(new THREE.Vector3());

  useEffect(() => {
    camera.position.copy(OVERVIEW_POS);
    if (controlsRef.current) {
      controlsRef.current.target.copy(OVERVIEW_TARGET);
      controlsRef.current.update();
    }
  }, [camera]);

  useEffect(() => {
    if (prevViewMode.current === 'pov' && viewMode === 'overview') {
      transitioningToOverview.current = true;
    } else if (viewMode === 'pov') {
      transitioningToOverview.current = false;
    }
    prevViewMode.current = viewMode;
  }, [viewMode]);

  // Smoothly re-center head-look toward stage when hopping to a new seat
  useEffect(() => {
    targetYawRef.current = 0;
    targetPitchRef.current = 0;
  }, [selectedSeat?.id, viewMode]);

  // Mouse/touch drag head-look while seated in POV mode
  useEffect(() => {
    if (viewMode !== 'pov') {
      isDraggingRef.current = false;
      return;
    }

    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      const sensitivity = 0.0028;
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current - dx * sensitivity,
        -MAX_YAW,
        MAX_YAW
      );
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current - dy * sensitivity,
        MIN_PITCH,
        MAX_PITCH
      );
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [viewMode, gl]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;

    if (viewMode === 'pov' && selectedSeat) {
      const posAlpha = 1 - Math.exp(-5.4 * dt);
      const rotAlpha = 1 - Math.exp(-6.2 * dt);
      const headAlpha = 1 - Math.exp(-10.0 * dt);

      currentYawRef.current = THREE.MathUtils.lerp(
        currentYawRef.current,
        targetYawRef.current,
        headAlpha
      );
      currentPitchRef.current = THREE.MathUtils.lerp(
        currentPitchRef.current,
        targetPitchRef.current,
        headAlpha
      );

      seatEyeVec.current.set(...selectedSeat.eyePosition);
      camera.position.lerp(seatEyeVec.current, posAlpha);

      seatLookVec.current.set(...selectedSeat.lookAtPosition);
      baseDir.current.subVectors(seatLookVec.current, seatEyeVec.current).normalize();

      const baseYaw = Math.atan2(-baseDir.current.x, -baseDir.current.z);
      const basePitch = Math.asin(THREE.MathUtils.clamp(baseDir.current.y, -0.95, 0.95));

      targetEuler.current.set(
        basePitch + currentPitchRef.current,
        baseYaw + currentYawRef.current,
        0,
        'YXZ'
      );
      targetQuat.current.setFromEuler(targetEuler.current);
      camera.quaternion.slerp(targetQuat.current, rotAlpha);

      if (controlsRef.current) {
        controlsRef.current.target.lerp(seatLookVec.current, posAlpha);
      }

      if (Math.abs(persp.fov - 56) > 0.05) {
        persp.fov = THREE.MathUtils.lerp(persp.fov, 56, posAlpha);
        persp.updateProjectionMatrix();
      }
      return;
    }

    // Overview architectural FOV
    if (Math.abs(persp.fov - 50) > 0.05) {
      const fovAlpha = 1 - Math.exp(-5.0 * dt);
      persp.fov = THREE.MathUtils.lerp(persp.fov, 50, fovAlpha);
      persp.updateProjectionMatrix();
    }

    if (transitioningToOverview.current && controlsRef.current) {
      const alpha = 1 - Math.exp(-4.8 * dt);
      desiredPos.current.copy(OVERVIEW_POS);
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.target.lerp(OVERVIEW_TARGET, alpha);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(OVERVIEW_POS) < 0.08 &&
        controlsRef.current.target.distanceTo(OVERVIEW_TARGET) < 0.08
      ) {
        transitioningToOverview.current = false;
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={viewMode === 'overview'}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={6.5}
      maxDistance={17.5}
      minPolarAngle={0.42}
      maxPolarAngle={1.38}
      minAzimuthAngle={-0.72}
      maxAzimuthAngle={0.72}
      onStart={() => {
        transitioningToOverview.current = false;
      }}
    />
  );
}
