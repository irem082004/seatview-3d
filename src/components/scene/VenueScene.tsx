import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { OVERVIEW_CAMERA, SeatData, ViewMode } from '../../data/venueLayout';
import { ConcertHall } from './ConcertHall';
import { MainStage } from './MainStage';
import { VenueSeats } from './VenueSeats';
import { CameraRig } from './CameraRig';

interface VenueSceneProps {
  selectedSeat: SeatData | null;
  hoveredSeatId: string | null;
  viewMode: ViewMode;
  onSelectSeat: (seat: SeatData) => void;
  onHoverSeat: (seatId: string | null) => void;
}

export function VenueScene({
  selectedSeat,
  hoveredSeatId,
  viewMode,
  onSelectSeat,
  onHoverSeat,
}: VenueSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: OVERVIEW_CAMERA.position,
          fov: 50,
          near: 0.1,
          far: 80,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        {/* Bright & airy daylight architectural background */}
        <color attach="background" args={['#F5F7FA']} />
        <fog attach="fog" args={['#F5F7FA', 28, 54]} />

        {/* Procedural architectural IBL Environment (zero external HDR files) */}
        <Environment resolution={256} frames={1}>
          {/* Bright skylight ceiling fill */}
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFFFFF"
            scale={[20, 24, 1]}
            position={[0, 14, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          {/* Warm sunlight clerestory side bounce */}
          <Lightformer
            form="rect"
            intensity={1.7}
            color="#FFF7E6"
            scale={[22, 8, 1]}
            position={[14, 6, 2]}
            rotation={[0, -Math.PI / 2, 0]}
          />
          {/* Cool sky fill opposite side */}
          <Lightformer
            form="rect"
            intensity={1.3}
            color="#E8F1FC"
            scale={[22, 8, 1]}
            position={[-14, 6, 2]}
            rotation={[0, Math.PI / 2, 0]}
          />
          {/* Warm oak floor bounce */}
          <Lightformer
            form="rect"
            intensity={0.75}
            color="#F3E5CE"
            scale={[20, 24, 1]}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Crisp daytime architectural lighting: warm sunlight + cool sky fill */}
        <ambientLight intensity={0.48} color="#F8FAFC" />
        <hemisphereLight args={['#EEF4FC', '#E6DCCD', 0.85]} />

        {/* Soft architectural key daylight with crisp shadows */}
        <directionalLight
          position={[8.5, 14.5, 7.5]}
          intensity={1.45}
          color="#FFFDF9"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-camera-near={2}
          shadow-camera-far={38}
          shadow-bias={-0.0004}
        />

        {/* Secondary cool sky fill directional light to soften shadows */}
        <directionalLight
          position={[-9.0, 10.0, -4.0]}
          intensity={0.48}
          color="#EBF3FF"
        />

        <ConcertHall />
        <MainStage />
        <VenueSeats
          selectedSeatId={selectedSeat?.id ?? null}
          hoveredSeatId={hoveredSeatId}
          viewMode={viewMode}
          onSelectSeat={onSelectSeat}
          onHoverSeat={onHoverSeat}
        />
        <CameraRig viewMode={viewMode} selectedSeat={selectedSeat} />
      </Canvas>
    </div>
  );
}
