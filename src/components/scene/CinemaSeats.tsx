import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Html, Line, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  AUDITORIUM,
  BookingStage,
  CINEMA_SEATS,
  CINEMA_ZONES,
  LeatherTheme,
  SeatData,
  SEATS_PER_ROW,
  ZoneId,
} from '../../data/cinemaLayout';
import {
  createVIPArmrestConsoleGeometry,
  createVIPFootrestGeometry,
  createVIPHeadrestGeometry,
  createVIPReclinerBackrestGeometry,
  createVIPReclinerCushionGeometry,
} from '../../utils/reclinerGeometry';
import { ParsedGLBSeat } from '../../utils/glbSeatParser';

interface CinemaSeatsProps {
  stage: BookingStage;
  leatherTheme: LeatherTheme;
  activeZoneId: ZoneId | null;
  hoveredZoneId: ZoneId | null;
  selectedSeatIds: string[];
  purchasedSeatIds: string[];
  hoveredSeatId: string | null;
  customGLBSeat: ParsedGLBSeat | null;
  glbRotationSteps: number;
  onHoverZone: (zoneId: ZoneId | null) => void;
  onSelectZone: (zoneId: ZoneId) => void;
  onHoverSeat: (seatId: string | null) => void;
  onSelectSeat: (seat: SeatData) => void;
}

const LEATHER_BLACK_AVAIL = new THREE.Color('#191C24');
const LEATHER_BLACK_DIM = new THREE.Color('#0E1015');
const LEATHER_BURGUNDY_AVAIL = new THREE.Color('#5A1C27');
const LEATHER_BURGUNDY_DIM = new THREE.Color('#2E0E14');

const COLOR_OCCUPIED = new THREE.Color('#2A2D36');
const COLOR_PURCHASED_MINE = new THREE.Color('#D4A338');
const COLOR_HOVER = new THREE.Color('#6F788C');
const COLOR_SELECTED_IVORY = new THREE.Color('#F7EBD3');

const LEATHER_NORMAL_SCALE = new THREE.Vector2(0.8, 0.8);

function getSeatColor(
  seat: SeatData,
  leatherTheme: LeatherTheme,
  stage: BookingStage,
  activeZoneId: ZoneId | null,
  hoveredZoneId: ZoneId | null,
  selectedSet: Set<string>,
  purchasedSet: Set<string>,
  hoveredSeatId: string | null
): THREE.Color {
  if (selectedSet.has(seat.id)) return COLOR_SELECTED_IVORY;
  if (purchasedSet.has(seat.id)) return COLOR_PURCHASED_MINE;
  if (seat.status === 'occupied') return COLOR_OCCUPIED;
  if (stage === 'seat' && seat.id === hoveredSeatId) return COLOR_HOVER;

  const baseAvail =
    leatherTheme === 'burgundy' ? LEATHER_BURGUNDY_AVAIL : LEATHER_BLACK_AVAIL;
  const baseDim =
    leatherTheme === 'burgundy' ? LEATHER_BURGUNDY_DIM : LEATHER_BLACK_DIM;

  const focusZone = stage === 'zone' ? hoveredZoneId : activeZoneId;
  if (stage === 'zone' && focusZone && seat.zoneId !== focusZone) {
    return baseDim;
  }

  return baseAvail;
}

function ZoneOutline3D({
  zoneId,
  isHighlighted,
  onHover,
  onSelect,
}: {
  zoneId: ZoneId;
  isHighlighted: boolean;
  onHover: (id: ZoneId | null) => void;
  onSelect: (id: ZoneId) => void;
}) {
  const zone = CINEMA_ZONES.find((z) => z.id === zoneId)!;
  const firstRowIdx = zone.rowIndices[0];
  const lastRowIdx = zone.rowIndices[zone.rowIndices.length - 1];

  const halfW = (SEATS_PER_ROW * AUDITORIUM.seatPitch) / 2 + 0.18;
  const zFront =
    AUDITORIUM.firstRowZ + firstRowIdx * AUDITORIUM.rowDepth - 0.54;
  const zBack =
    AUDITORIUM.firstRowZ + lastRowIdx * AUDITORIUM.rowDepth + 0.58;
  const yFront = firstRowIdx * AUDITORIUM.rowStepY + 1.24;
  const yBack = lastRowIdx * AUDITORIUM.rowStepY + 1.24;

  const points = useMemo<[number, number, number][]>(
    () => [
      [-halfW, yFront, zFront],
      [halfW, yFront, zFront],
      [halfW, yBack, zBack],
      [-halfW, yBack, zBack],
      [-halfW, yFront, zFront],
    ],
    [halfW, yFront, yBack, zFront, zBack]
  );

  const centerZ = (zFront + zBack) / 2;
  const centerY = (yFront + yBack) / 2;
  const depth = zBack - zFront;
  const rise = yBack - yFront;
  const slopeLen = Math.hypot(depth, rise);
  const slopeAngle = Math.atan2(rise, depth);

  return (
    <group>
      <Line
        points={points}
        color={isHighlighted ? '#FFFFFF' : '#525866'}
        lineWidth={isHighlighted ? 2.6 : 1.0}
        transparent
        opacity={isHighlighted ? 0.96 : 0.28}
      />

      {isHighlighted && (
        <Html
          position={[0, yBack + 0.45, zBack + 0.12]}
          center
          distanceFactor={16}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-lg border border-white/20 bg-[#0B0D12]/90 px-3 py-1.5 text-center shadow-2xl backdrop-blur-md">
            <div className="text-[11px] font-bold tracking-[0.14em] text-white uppercase">
              {zone.englishTag}
            </div>
            <div className="mt-0.5 text-[10.5px] font-medium text-zinc-300">
              {zone.rowRangeLabel} • {zone.price} ₺
            </div>
          </div>
        </Html>
      )}

      <mesh
        position={[0, centerY, centerZ]}
        rotation={[-Math.PI / 2 - slopeAngle, 0, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover(zoneId);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHover(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 6) return;
          onSelect(zoneId);
        }}
      >
        <planeGeometry args={[halfW * 2, slopeLen]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={isHighlighted ? 0.04 : 0}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function GLBCinemaSeats({
  glbSeat,
  glbRotationSteps,
  stage,
  leatherTheme,
  activeZoneId,
  hoveredZoneId,
  selectedSeatIds,
  purchasedSeatIds,
  hoveredSeatId,
  onPointerMove,
  onPointerOut,
  onClick,
}: {
  glbSeat: ParsedGLBSeat;
  glbRotationSteps: number;
  stage: BookingStage;
  leatherTheme: LeatherTheme;
  activeZoneId: ZoneId | null;
  hoveredZoneId: ZoneId | null;
  selectedSeatIds: string[];
  purchasedSeatIds: string[];
  hoveredSeatId: string | null;
  onPointerMove: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut: (e: ThreeEvent<PointerEvent>) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const count = CINEMA_SEATS.length;
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const extraRotY = glbRotationSteps * (Math.PI / 2);

    meshRefs.current.forEach((mesh) => {
      if (!mesh) return;
      for (let i = 0; i < count; i++) {
        const seat = CINEMA_SEATS[i];
        dummy.position.set(seat.x, seat.floorY, seat.z);
        dummy.rotation.set(0, seat.rotationY + extraRotY, 0);
        dummy.scale.set(1.12, 1.05, 1.12);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [count, glbSeat, glbRotationSteps]);

  useEffect(() => {
    const selectedSet = new Set(selectedSeatIds);
    const purchasedSet = new Set(purchasedSeatIds);

    glbSeat.parts.forEach((part, partIdx) => {
      const mesh = meshRefs.current[partIdx];
      if (!mesh || !part.isTintable) return;
      for (let i = 0; i < count; i++) {
        const seat = CINEMA_SEATS[i];
        const col = getSeatColor(
          seat,
          leatherTheme,
          stage,
          activeZoneId,
          hoveredZoneId,
          selectedSet,
          purchasedSet,
          hoveredSeatId
        );
        mesh.setColorAt(i, col);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [
    count,
    glbSeat,
    leatherTheme,
    stage,
    activeZoneId,
    hoveredZoneId,
    selectedSeatIds,
    purchasedSeatIds,
    hoveredSeatId,
  ]);

  return (
    <group>
      {glbSeat.parts.map((part, partIdx) => (
        <instancedMesh
          key={`${glbSeat.name}-${partIdx}`}
          ref={(el) => {
            meshRefs.current[partIdx] = el;
          }}
          args={[part.geometry, part.material, count]}
          onPointerMove={onPointerMove}
          onPointerOut={onPointerOut}
          onClick={onClick}
        />
      ))}
    </group>
  );
}

export function CinemaSeats({
  stage,
  leatherTheme,
  activeZoneId,
  hoveredZoneId,
  selectedSeatIds,
  purchasedSeatIds,
  hoveredSeatId,
  customGLBSeat,
  glbRotationSteps,
  onHoverZone,
  onSelectZone,
  onHoverSeat,
  onSelectSeat,
}: CinemaSeatsProps) {
  const count = CINEMA_SEATS.length;

  const leatherMaps = useTexture({
    normalMap: '/textures/leather_nor.jpg',
    roughnessMap: '/textures/leather_rough.jpg',
  });

  useEffect(() => {
    [leatherMaps.normalMap, leatherMaps.roughnessMap].forEach((tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      tex.anisotropy = 8;
      tex.needsUpdate = true;
    });
  }, [leatherMaps]);

  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const footrestRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const headrestRef = useRef<THREE.InstancedMesh>(null);
  const leftArmRef = useRef<THREE.InstancedMesh>(null);
  const rightArmRef = useRef<THREE.InstancedMesh>(null);
  const cupRimLeftRef = useRef<THREE.InstancedMesh>(null);
  const cupRimRightRef = useRef<THREE.InstancedMesh>(null);
  const cupWellRef = useRef<THREE.InstancedMesh>(null);
  const selectedGlowRef = useRef<THREE.PointLight>(null);

  const geometries = useMemo(() => {
    const cushion = createVIPReclinerCushionGeometry();
    const footrest = createVIPFootrestGeometry();
    const backrest = createVIPReclinerBackrestGeometry();
    const headrest = createVIPHeadrestGeometry();
    const armConsole = createVIPArmrestConsoleGeometry();
    const cupWell = new THREE.CylinderGeometry(0.044, 0.04, 0.06, 16);
    const cupRim = new THREE.TorusGeometry(0.045, 0.006, 10, 20);
    cupRim.rotateX(Math.PI / 2);

    return { cushion, footrest, backrest, headrest, armConsole, cupWell, cupRim };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  useEffect(() => {
    if (customGLBSeat) return;

    const dummy = new THREE.Object3D();
    const partOffset = new THREE.Matrix4();
    const seatMatrix = new THREE.Matrix4();
    const finalMatrix = new THREE.Matrix4();

    const setPart = (
      mesh: THREE.InstancedMesh | null,
      i: number,
      pos: [number, number, number],
      rotX = 0
    ) => {
      if (!mesh) return;
      partOffset.makeRotationX(rotX);
      partOffset.setPosition(pos[0], pos[1], pos[2]);
      finalMatrix.multiplyMatrices(seatMatrix, partOffset);
      mesh.setMatrixAt(i, finalMatrix);
    };

    for (let i = 0; i < count; i++) {
      const seat = CINEMA_SEATS[i];
      dummy.position.set(seat.x, seat.floorY, seat.z);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      seatMatrix.copy(dummy.matrix);

      setPart(cushionRef.current, i, [0, 0.37, -0.05], 0.08);
      setPart(footrestRef.current, i, [0, 0.19, -0.35], 0.2);
      setPart(backrestRef.current, i, [0, 0.65, 0.24], 0.22);
      setPart(headrestRef.current, i, [0, 0.99, 0.28], 0.14);
      setPart(leftArmRef.current, i, [-0.365, 0.29, -0.01], 0);
      setPart(rightArmRef.current, i, [0.365, 0.29, -0.01], 0);
      setPart(cupWellRef.current, i, [0.365, 0.56, -0.26], 0);
      setPart(cupRimRightRef.current, i, [0.365, 0.588, -0.26], 0);
      setPart(cupRimLeftRef.current, i, [-0.365, 0.588, -0.26], 0);
    }

    [
      cushionRef.current,
      footrestRef.current,
      backrestRef.current,
      headrestRef.current,
      leftArmRef.current,
      rightArmRef.current,
      cupWellRef.current,
      cupRimLeftRef.current,
      cupRimRightRef.current,
    ].forEach((mesh) => {
      if (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    });
  }, [count, customGLBSeat]);

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);
  const purchasedSet = useMemo(
    () => new Set(purchasedSeatIds),
    [purchasedSeatIds]
  );

  useEffect(() => {
    if (customGLBSeat) return;

    const meshes = [
      cushionRef.current,
      footrestRef.current,
      backrestRef.current,
      headrestRef.current,
      leftArmRef.current,
      rightArmRef.current,
    ];
    if (meshes.some((m) => !m)) return;

    for (let i = 0; i < count; i++) {
      const seat = CINEMA_SEATS[i];
      const col = getSeatColor(
        seat,
        leatherTheme,
        stage,
        activeZoneId,
        hoveredZoneId,
        selectedSet,
        purchasedSet,
        hoveredSeatId
      );
      meshes.forEach((m) => m!.setColorAt(i, col));
    }

    meshes.forEach((m) => {
      if (m?.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }, [
    count,
    customGLBSeat,
    leatherTheme,
    stage,
    activeZoneId,
    hoveredZoneId,
    selectedSet,
    purchasedSet,
    hoveredSeatId,
  ]);

  useFrame(({ clock }) => {
    if (selectedGlowRef.current) {
      selectedGlowRef.current.intensity =
        5.5 + Math.sin(clock.getElapsedTime() * 2.4) * 0.8;
    }
  });

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (stage !== 'seat' && stage !== 'pov') return;
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = CINEMA_SEATS[e.instanceId];
    if (!seat) return;

    if (seat.status === 'occupied' || purchasedSet.has(seat.id)) {
      document.body.style.cursor = 'not-allowed';
      onHoverSeat(null);
      return;
    }
    document.body.style.cursor = 'pointer';
    if (hoveredSeatId !== seat.id) {
      onHoverSeat(seat.id);
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (stage !== 'seat' && stage !== 'pov') return;
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverSeat(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (stage !== 'seat' && stage !== 'pov') return;
    e.stopPropagation();
    if (e.delta > 6) return;
    if (e.instanceId === undefined) return;

    const seat = CINEMA_SEATS[e.instanceId];
    if (!seat || seat.status === 'occupied' || purchasedSet.has(seat.id)) return;
    onSelectSeat(seat);
  };

  const selectedSeats = useMemo(
    () => CINEMA_SEATS.filter((s) => selectedSet.has(s.id)),
    [selectedSet]
  );
  const hoveredSeat = hoveredSeatId
    ? CINEMA_SEATS.find((s) => s.id === hoveredSeatId) ?? null
    : null;
  const primaryGlowSeat =
    selectedSeats.length > 0 ? selectedSeats[selectedSeats.length - 1] : null;

  const leatherProps = {
    color: '#FFFFFF',
    normalMap: leatherMaps.normalMap,
    normalScale: LEATHER_NORMAL_SCALE,
    roughnessMap: leatherMaps.roughnessMap,
    roughness: 0.44,
    metalness: 0.08,
    clearcoat: 0.42,
    clearcoatRoughness: 0.26,
  } as const;

  return (
    <group>
      {customGLBSeat ? (
        <GLBCinemaSeats
          glbSeat={customGLBSeat}
          glbRotationSteps={glbRotationSteps}
          stage={stage}
          leatherTheme={leatherTheme}
          activeZoneId={activeZoneId}
          hoveredZoneId={hoveredZoneId}
          selectedSeatIds={selectedSeatIds}
          purchasedSeatIds={purchasedSeatIds}
          hoveredSeatId={hoveredSeatId}
          onPointerMove={handlePointerMove}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        />
      ) : (
        <group>
          <instancedMesh
            ref={cushionRef}
            args={[geometries.cushion, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} />
          </instancedMesh>

          <instancedMesh
            ref={footrestRef}
            args={[geometries.footrest, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} />
          </instancedMesh>

          <instancedMesh
            ref={backrestRef}
            args={[geometries.backrest, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} />
          </instancedMesh>

          <instancedMesh
            ref={headrestRef}
            args={[geometries.headrest, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} />
          </instancedMesh>

          <instancedMesh
            ref={leftArmRef}
            args={[geometries.armConsole, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} clearcoat={0.48} />
          </instancedMesh>

          <instancedMesh
            ref={rightArmRef}
            args={[geometries.armConsole, undefined, count]}
            onPointerMove={handlePointerMove}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          >
            <meshPhysicalMaterial {...leatherProps} clearcoat={0.48} />
          </instancedMesh>

          <instancedMesh
            ref={cupWellRef}
            args={[geometries.cupWell, undefined, count]}
          >
            <meshStandardMaterial color="#090B0F" roughness={0.28} metalness={0.4} />
          </instancedMesh>

          <instancedMesh
            ref={cupRimLeftRef}
            args={[geometries.cupRim, undefined, count]}
          >
            <meshStandardMaterial color="#CBD5E1" roughness={0.2} metalness={0.9} />
          </instancedMesh>

          <instancedMesh
            ref={cupRimRightRef}
            args={[geometries.cupRim, undefined, count]}
          >
            <meshStandardMaterial color="#CBD5E1" roughness={0.2} metalness={0.9} />
          </instancedMesh>
        </group>
      )}

      {/* Stage 1: Glowing 3D White Architectural Zone Bounding Frames */}
      {stage === 'zone' && (
        <>
          <ZoneOutline3D
            zoneId="front"
            isHighlighted={
              hoveredZoneId === 'front' ||
              (!hoveredZoneId && activeZoneId === 'front')
            }
            onHover={onHoverZone}
            onSelect={onSelectZone}
          />
          <ZoneOutline3D
            zoneId="rear"
            isHighlighted={
              hoveredZoneId === 'rear' ||
              (!hoveredZoneId && activeZoneId === 'rear')
            }
            onHover={onHoverZone}
            onSelect={onSelectZone}
          />
        </>
      )}

      {/* Stage 2: Hover Floating Badge */}
      {stage === 'seat' && hoveredSeat && !selectedSet.has(hoveredSeat.id) && (
        <Html
          position={[hoveredSeat.x, hoveredSeat.floorY + 1.32, hoveredSeat.z + 0.1]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded-md border border-white/25 bg-[#0A0C12]/90 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xl backdrop-blur-md">
            {hoveredSeat.rowLabel}
            {hoveredSeat.seatNumber} • {hoveredSeat.price} ₺
          </div>
        </Html>
      )}

      {/* Stage 2: Floating Ivory Badges on All Selected Seats + Warm Accent Light */}
      {stage === 'seat' &&
        selectedSeats.map((s) => (
          <Html
            key={s.id}
            position={[s.x, s.floorY + 1.38, s.z + 0.1]}
            center
            style={{ pointerEvents: 'none' }}
          >
            <div className="whitespace-nowrap rounded-md border border-[#F7EBD3]/60 bg-[#F7EBD3] px-2.5 py-0.5 text-[11px] font-bold text-[#0D0F14] shadow-lg">
              {s.rowLabel}
              {s.seatNumber}
            </div>
          </Html>
        ))}

      {stage === 'seat' && primaryGlowSeat && (
        <pointLight
          ref={selectedGlowRef}
          position={[
            primaryGlowSeat.x,
            primaryGlowSeat.floorY + 1.45,
            primaryGlowSeat.z - 0.1,
          ]}
          color="#FFF2D6"
          intensity={5.5}
          distance={4.2}
          decay={2}
        />
      )}
    </group>
  );
}
