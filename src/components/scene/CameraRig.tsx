import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  BookingStage,
  SeatData,
  TOP_DOWN_CAMERA,
  ZONE_BY_ID,
  ZoneId,
} from '../../data/cinemaLayout';

interface CameraRigProps {
  stage: BookingStage;
  activeZoneId: ZoneId;
  selectedSeat: SeatData | null;
}

const MAX_YAW = 1.26; // ~72 deg left/right head-look down the leather recliner row!
const MIN_PITCH = -0.4;
const MAX_PITCH = 0.45;

export function CameraRig({
  stage,
  activeZoneId,
  selectedSeat,
}: CameraRigProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const isGliding = useRef(true);
  const goalPos = useRef(new THREE.Vector3(...TOP_DOWN_CAMERA.position));
  const goalTarget = useRef(new THREE.Vector3(...TOP_DOWN_CAMERA.target));

  // POV drag head-look refs
  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const currentYawRef = useRef(0);
  const currentPitchRef = useRef(0);

  // Reusable math vectors
  const baseDir = useRef(new THREE.Vector3());
  const targetEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const targetQuat = useRef(new THREE.Quaternion());
  const seatEyeVec = useRef(new THREE.Vector3());
  const seatLookVec = useRef(new THREE.Vector3());

  // Initialize camera to Stage 1 Top-Down architectural shot
  useEffect(() => {
    camera.position.set(...TOP_DOWN_CAMERA.position);
    if (controlsRef.current) {
      controlsRef.current.target.set(...TOP_DOWN_CAMERA.target);
      controlsRef.current.update();
    }
  }, [camera]);

  // Update camera choreography goal whenever Stage or Zone changes
  useEffect(() => {
    if (stage === 'zone') {
      goalPos.current.set(...TOP_DOWN_CAMERA.position);
      goalTarget.current.set(...TOP_DOWN_CAMERA.target);
      isGliding.current = true;
    } else if (stage === 'seat') {
      const z = ZONE_BY_ID[activeZoneId];
      goalPos.current.set(...z.seatCameraPosition);
      goalTarget.current.set(...z.seatCameraTarget);
      isGliding.current = true;
    } else {
      isGliding.current = false;
    }
  }, [stage, activeZoneId]);

  // Smoothly recenter head-look when entering POV or switching seats
  useEffect(() => {
    targetYawRef.current = 0;
    targetPitchRef.current = 0;
  }, [selectedSeat?.id, stage]);

  // Mouse/touch drag head-look in POV mode
  useEffect(() => {
    const isPov = stage === 'pov' || stage === 'ticket';
    if (!isPov) {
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

      const sensitivity = 0.0032;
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
  }, [stage, gl]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;
    const isPov =
      stage === 'pov' || stage === 'ticket' || stage === 'checkout';

    if (isPov && selectedSeat) {
      const posAlpha = 1 - Math.exp(-4.6 * dt);
      const rotAlpha = 1 - Math.exp(-5.4 * dt);
      const headAlpha = 1 - Math.exp(-9.0 * dt);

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

    const desiredFov = stage === 'zone' ? 46 : 48;
    if (Math.abs(persp.fov - desiredFov) > 0.05) {
      persp.fov = THREE.MathUtils.lerp(
        persp.fov,
        desiredFov,
        1 - Math.exp(-4.5 * dt)
      );
      persp.updateProjectionMatrix();
    }

    if (isGliding.current && controlsRef.current) {
      const alpha = 1 - Math.exp(-4.2 * dt);
      camera.position.lerp(goalPos.current, alpha);
      controlsRef.current.target.lerp(goalTarget.current, alpha);
      controlsRef.current.update();

      if (
        camera.position.distanceTo(goalPos.current) < 0.06 &&
        controlsRef.current.target.distanceTo(goalTarget.current) < 0.06
      ) {
        isGliding.current = false;
      }
    }
  });

  const orbitEnabled = stage === 'zone' || stage === 'seat';

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={3.8}
      maxDistance={16.5}
      minPolarAngle={0.14}
      maxPolarAngle={1.42}
      onStart={() => {
        isGliding.current = false;
      }}
    />
  );
}
