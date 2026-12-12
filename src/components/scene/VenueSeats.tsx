import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SeatData, VENUE_SEATS, ViewMode } from '../../data/venueLayout';

interface VenueSeatsProps {
  selectedSeatId: string | null;
  hoveredSeatId: string | null;
  viewMode: ViewMode;
  onSelectSeat: (seat: SeatData) => void;
  onHoverSeat: (seatId: string | null) => void;
}

// Bright Concert Hall seat palette
const COLOR_AVAILABLE = new THREE.Color('#64748B'); // Clean slate grey
const COLOR_HOVER = new THREE.Color('#D4A338'); // Warm mustard hover
const COLOR_OCCUPIED = new THREE.Color('#CBD5E1'); // Soft light silver
const COLOR_SELECTED = new THREE.Color('#EAB308'); // Vibrant mustard selected

const COLOR_BACK_AVAILABLE = new THREE.Color('#5A697F');
const COLOR_BACK_HOVER = new THREE.Color('#CFA034');
const COLOR_BACK_OCCUPIED = new THREE.Color('#C1CCD9');
const COLOR_BACK_SELECTED = new THREE.Color('#DFAA07');

const COLOR_WOOD_DEFAULT = new THREE.Color('#D8BC94');
const COLOR_WOOD_OCCUPIED = new THREE.Color('#E3DCD0');
const COLOR_WOOD_HOVER = new THREE.Color('#D4A338');
const COLOR_WOOD_SELECTED = new THREE.Color('#EAB308');

function createRoundedSeatPart(
  width: number,
  height: number,
  depth: number,
  radius: number
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(depth - 0.036, 0.02),
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.center();
  return geo;
}

export function VenueSeats({
  selectedSeatId,
  hoveredSeatId,
  viewMode,
  onSelectSeat,
  onHoverSeat,
}: VenueSeatsProps) {
  const count = VENUE_SEATS.length; // 176 seats

  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const woodShellRef = useRef<THREE.InstancedMesh>(null);
  const leftWoodArmRef = useRef<THREE.InstancedMesh>(null);
  const rightWoodArmRef = useRef<THREE.InstancedMesh>(null);
  const pedestalRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const geometries = useMemo(() => {
    // Contoured upholstered seat cushion
    const cushion = createRoundedSeatPart(0.51, 0.11, 0.44, 0.055);
    // Ergonomic upholstered backrest
    const backrest = createRoundedSeatPart(0.5, 0.56, 0.085, 0.065);
    // Warm light-oak bentwood outer acoustic back shell (modern concert hall detail)
    const woodShell = createRoundedSeatPart(0.52, 0.6, 0.04, 0.07);
    // Slim oak wood armrest cap
    const arm = new THREE.BoxGeometry(0.064, 0.055, 0.41);
    // Slim brushed-graphite floor pedestal
    const pedestal = new THREE.BoxGeometry(0.32, 0.34, 0.18);

    return { cushion, backrest, woodShell, arm, pedestal };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  // Populate static instance matrices once for all 176 seats
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const partOffset = new THREE.Matrix4();
    const seatMatrix = new THREE.Matrix4();
    const finalMatrix = new THREE.Matrix4();

    const setPartMatrix = (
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
      const seat = VENUE_SEATS[i];
      dummy.position.set(seat.x, seat.floorY, seat.z);
      dummy.rotation.set(0, seat.rotationY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      seatMatrix.copy(dummy.matrix);

      // Local space: seat faces -Z (toward stage)
      setPartMatrix(pedestalRef.current, i, [0, 0.17, 0.02], 0);
      setPartMatrix(cushionRef.current, i, [0, 0.4, -0.02], 0.06);
      setPartMatrix(backrestRef.current, i, [0, 0.72, 0.2], 0.16);
      // Warm oak acoustic wood shell hugging the back of the seat (+Z side)
      setPartMatrix(woodShellRef.current, i, [0, 0.73, 0.255], 0.16);
      // Warm oak armrest trim
      setPartMatrix(leftWoodArmRef.current, i, [-0.285, 0.56, 0.0], 0);
      setPartMatrix(rightWoodArmRef.current, i, [0.285, 0.56, 0.0], 0);
    }

    [
      cushionRef.current,
      backrestRef.current,
      woodShellRef.current,
      leftWoodArmRef.current,
      rightWoodArmRef.current,
      pedestalRef.current,
    ].forEach((mesh) => {
      if (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    });
  }, [count]);

  // Reactively update seat fabric & outer acoustic shell colors for available / hover / occupied / selected
  useEffect(() => {
    const cushion = cushionRef.current;
    const backrest = backrestRef.current;
    const woodShell = woodShellRef.current;
    if (!cushion || !backrest || !woodShell) return;

    for (let i = 0; i < count; i++) {
      const seat = VENUE_SEATS[i];
      let cColor = COLOR_AVAILABLE;
      let bColor = COLOR_BACK_AVAILABLE;
      let wColor = COLOR_WOOD_DEFAULT;

      if (seat.status === 'occupied') {
        cColor = COLOR_OCCUPIED;
        bColor = COLOR_BACK_OCCUPIED;
        wColor = COLOR_WOOD_OCCUPIED;
      } else if (seat.id === selectedSeatId) {
        cColor = COLOR_SELECTED;
        bColor = COLOR_BACK_SELECTED;
        wColor = COLOR_WOOD_SELECTED;
      } else if (seat.id === hoveredSeatId) {
        cColor = COLOR_HOVER;
        bColor = COLOR_BACK_HOVER;
        wColor = COLOR_WOOD_HOVER;
      }

      cushion.setColorAt(i, cColor);
      backrest.setColorAt(i, bColor);
      woodShell.setColorAt(i, wColor);
    }

    if (cushion.instanceColor) cushion.instanceColor.needsUpdate = true;
    if (backrest.instanceColor) backrest.instanceColor.needsUpdate = true;
    if (woodShell.instanceColor) woodShell.instanceColor.needsUpdate = true;
  }, [count, selectedSeatId, hoveredSeatId]);

  useFrame(({ clock }) => {
    if (ringRef.current) {
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.8) * 0.04;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.instanceId === undefined) return;
    const seat = VENUE_SEATS[e.instanceId];
    if (!seat) return;

    if (seat.status === 'occupied') {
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
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverSeat(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    if (e.instanceId === undefined) return;

    const seat = VENUE_SEATS[e.instanceId];
    if (!seat || seat.status === 'occupied') return;
    onSelectSeat(seat);
  };

  const selectedSeat = selectedSeatId
    ? VENUE_SEATS.find((s) => s.id === selectedSeatId) ?? null
    : null;

  return (
    <group>
      {/* Interactive upholstered seat cushions & backrests */}
      <instancedMesh
        ref={cushionRef}
        args={[geometries.cushion, undefined, count]}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial color="#FFFFFF" roughness={0.82} metalness={0.03} />
      </instancedMesh>

      <instancedMesh
        ref={backrestRef}
        args={[geometries.backrest, undefined, count]}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial color="#FFFFFF" roughness={0.8} metalness={0.03} />
      </instancedMesh>

      {/* Warm light-oak wood acoustic back shells (highlights mustard when selected/hovered so it pops from behind too) */}
      <instancedMesh
        ref={woodShellRef}
        args={[geometries.woodShell, undefined, count]}
        castShadow
        receiveShadow
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshStandardMaterial color="#FFFFFF" roughness={0.58} metalness={0.04} />
      </instancedMesh>

      {/* Warm oak armrests */}
      <instancedMesh
        ref={leftWoodArmRef}
        args={[geometries.arm, undefined, count]}
        castShadow
      >
        <meshStandardMaterial color="#CFAF82" roughness={0.56} metalness={0.04} />
      </instancedMesh>

      <instancedMesh
        ref={rightWoodArmRef}
        args={[geometries.arm, undefined, count]}
        castShadow
      >
        <meshStandardMaterial color="#CFAF82" roughness={0.56} metalness={0.04} />
      </instancedMesh>

      {/* Brushed architectural metal floor pedestals */}
      <instancedMesh
        ref={pedestalRef}
        args={[geometries.pedestal, undefined, count]}
        castShadow
      >
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.45} />
      </instancedMesh>

      {/* Crisp mustard-yellow floor indicator ring + subtle floating pin on selected seat in Overview */}
      {selectedSeat && viewMode === 'overview' && (
        <group
          position={[selectedSeat.x, selectedSeat.floorY + 0.015, selectedSeat.z + 0.02]}
          rotation={[0, selectedSeat.rotationY, 0]}
        >
          <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.35, 0.44, 36]} />
            <meshBasicMaterial
              color="#D4A338"
              transparent
              opacity={0.95}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Minimal floating mustard indicator diamond above backrest for instant readability in bright hall */}
          <mesh position={[0, 1.32, 0.14]} rotation={[0, Math.PI / 4, 0]}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color="#EAB308"
              emissive="#D4A338"
              emissiveIntensity={0.35}
              roughness={0.3}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
