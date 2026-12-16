import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import {
  BookingStage,
  LeatherTheme,
  SeatData,
  TOP_DOWN_CAMERA,
  ZoneId,
} from '../../data/cinemaLayout';
import { ParsedGLBSeat } from '../../utils/glbSeatParser';
import { CinemaAuditorium } from './CinemaAuditorium';
import { CinemaScreen } from './CinemaScreen';
import { CinemaSeats } from './CinemaSeats';
import { CameraRig } from './CameraRig';

interface CinemaSceneProps {
  stage: BookingStage;
  leatherTheme: LeatherTheme;
  manualLightsOn: boolean;
  activeZoneId: ZoneId;
  hoveredZoneId: ZoneId | null;
  selectedSeatIds: string[];
  purchasedSeatIds: string[];
  povSeat: SeatData | null;
  hoveredSeatId: string | null;
  customGLBSeat: ParsedGLBSeat | null;
  glbRotationSteps: number;
  onHoverZone: (zoneId: ZoneId | null) => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onHoverSeat: (seatId: string | null) => void;
  onSelectSeat: (seat: SeatData) => void;
}

export function CinemaScene({
  stage,
  leatherTheme,
  manualLightsOn,
  activeZoneId,
  hoveredZoneId,
  selectedSeatIds,
  purchasedSeatIds,
  povSeat,
  hoveredSeatId,
  customGLBSeat,
  glbRotationSteps,
  onHoverZone,
  onSelectZone,
  onHoverSeat,
  onSelectSeat,
}: CinemaSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        dpr={[1, 2]}
        camera={{
          position: TOP_DOWN_CAMERA.position,
          fov: 46,
          near: 0.1,
          far: 65,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#050608']} />
        <fog attach="fog" args={['#050608', 22, 44]} />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#E8F0FA"
            scale={[14, 6.5, 1]}
            position={[0, 4.5, -11]}
            rotation={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFFDF8"
            scale={[14, 2.2, 1]}
            position={[-9.5, 5.2, 1.5]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            color="#FFFDF8"
            scale={[14, 2.2, 1]}
            position={[9.5, 5.2, 1.5]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#CBD5E1"
            scale={[12, 14, 1]}
            position={[0, 12, 1]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </Environment>

        <Suspense fallback={null}>
          <CinemaAuditorium
            stage={stage}
            leatherTheme={leatherTheme}
            manualLightsOn={manualLightsOn}
          />
          <CinemaScreen stage={stage} />
          <CinemaSeats
            stage={stage}
            leatherTheme={leatherTheme}
            activeZoneId={activeZoneId}
            hoveredZoneId={hoveredZoneId}
            selectedSeatIds={selectedSeatIds}
            purchasedSeatIds={purchasedSeatIds}
            hoveredSeatId={hoveredSeatId}
            customGLBSeat={customGLBSeat}
            glbRotationSteps={glbRotationSteps}
            onHoverZone={onHoverZone}
            onSelectZone={onSelectZone}
            onHoverSeat={onHoverSeat}
            onSelectSeat={onSelectSeat}
          />
        </Suspense>

        <CameraRig
          stage={stage}
          activeZoneId={activeZoneId}
          selectedSeat={povSeat}
        />

        <EffectComposer multisampling={0}>
          <Bloom
            luminanceThreshold={1.06}
            mipmapBlur
            intensity={0.44}
            radius={0.55}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
