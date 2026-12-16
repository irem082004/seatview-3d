import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  AUDITORIUM,
  BookingStage,
  LeatherTheme,
  ROWS,
} from '../../data/cinemaLayout';
import { createHourglassSconceBeamTexture } from '../../utils/sconceTextures';

interface CinemaAuditoriumProps {
  stage: BookingStage;
  leatherTheme: LeatherTheme;
  manualLightsOn: boolean;
}

const CARPET_NORMAL_SCALE = new THREE.Vector2(0.85, 0.85);

export function CinemaAuditorium({
  stage,
  leatherTheme,
  manualLightsOn,
}: CinemaAuditoriumProps) {
  const carpetMaps = useTexture({
    map: '/textures/carpet_diff.jpg',
    normalMap: '/textures/carpet_nor.jpg',
    roughnessMap: '/textures/carpet_rough.jpg',
  });

  useEffect(() => {
    carpetMaps.map.colorSpace = THREE.SRGBColorSpace;
    [carpetMaps.map, carpetMaps.normalMap, carpetMaps.roughnessMap].forEach(
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(10, 8);
        tex.anisotropy = 8;
        tex.needsUpdate = true;
      }
    );
  }, [carpetMaps]);

  const sconceBeamTex = useMemo(() => createHourglassSconceBeamTexture(), []);
  useEffect(() => () => sconceBeamTex.dispose(), [sconceBeamTex]);

  // Smooth dimming refs (when entering POV/ticket mode, house lights smoothly dim!)
  const lightLevelRef = useRef(1.0);
  const sconceBeamMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyDirRef = useRef<THREE.DirectionalLight>(null);
  const rimDirRef = useRef<THREE.DirectionalLight>(null);
  const wallLightRefs = useRef<Array<THREE.PointLight | null>>([]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const isMovieMode =
      stage === 'pov' || stage === 'ticket' || stage === 'checkout';

    // Target house illumination: bright inspection in Zone/Seat (even brighter in Burgundy mode), dimmed in POV/Ticket
    let targetLevel = 0.92;
    if (isMovieMode) {
      targetLevel = manualLightsOn ? 0.48 : 0.16;
    } else if (leatherTheme === 'burgundy') {
      targetLevel = manualLightsOn ? 1.45 : 0.55;
    } else {
      targetLevel = manualLightsOn ? 0.95 : 0.35;
    }

    const alpha = 1 - Math.exp(-3.0 * dt);
    lightLevelRef.current = THREE.MathUtils.lerp(
      lightLevelRef.current,
      targetLevel,
      alpha
    );
    const lvl = lightLevelRef.current;

    const beamOpacity = THREE.MathUtils.clamp(0.18 + lvl * 0.78, 0.16, 0.98);
    sconceBeamMatsRef.current.forEach((mat) => {
      if (mat) mat.opacity = beamOpacity;
    });
    if (ambientRef.current) {
      ambientRef.current.intensity = 0.18 + lvl * 0.42;
    }
    if (hemiRef.current) {
      hemiRef.current.intensity = 0.22 + lvl * 0.68;
    }
    if (keyDirRef.current) {
      keyDirRef.current.intensity = 0.28 + lvl * 1.15;
    }
    if (rimDirRef.current) {
      rimDirRef.current.intensity = 0.22 + lvl * 0.78;
    }
    wallLightRefs.current.forEach((pl) => {
      if (pl) pl.intensity = 5.5 + lvl * 22;
    });
  });

  const halfRoomW = AUDITORIUM.roomWidth / 2;
  const roomLength = AUDITORIUM.roomBackZ - AUDITORIUM.roomFrontZ;
  const roomCenterZ = (AUDITORIUM.roomFrontZ + AUDITORIUM.roomBackZ) / 2;
  const tierWidth = AUDITORIUM.roomWidth - 0.1;
  const topRowY = (ROWS.length - 1) * AUDITORIUM.rowStepY;

  // 5 architectural wall sconce bays along both left & right dark walls
  const sconceConfigs = [
    { z: -5.4, y: 4.1 },
    { z: -2.2, y: 4.5 },
    { z: 1.0, y: 5.0 },
    { z: 4.2, y: 5.5 },
    { z: 7.4, y: 6.1 },
  ];

  // Vertical acoustic wall pilasters between sconces
  const wallPilasterZs = [-6.8, -3.8, -0.6, 2.6, 5.8, 8.8];

  return (
    <group>
      {/* Front flat dark carpet floor between screen and Row A */}
      <mesh position={[0, -0.05, -6.5]} receiveShadow>
        <boxGeometry args={[tierWidth, 0.1, 5.8]} />
        <meshStandardMaterial
          map={carpetMaps.map}
          normalMap={carpetMaps.normalMap}
          normalScale={CARPET_NORMAL_SCALE}
          roughnessMap={carpetMaps.roughnessMap}
          color="#2B2E38"
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* 10 Stadium-tiered platforms + crisp glowing white outer stair step LEDs */}
      {ROWS.map((rowLabel, rowIndex) => {
        const floorY = rowIndex * AUDITORIUM.rowStepY;
        const zCenter = AUDITORIUM.firstRowZ + rowIndex * AUDITORIUM.rowDepth;
        const isLast = rowIndex === ROWS.length - 1;
        const depth = isLast
          ? AUDITORIUM.rowDepth + 2.2
          : AUDITORIUM.rowDepth + 0.02;
        const adjustedZ = isLast ? zCenter + 1.1 : zCenter;
        const tierHeight = floorY + 0.4;
        const frontEdgeZ = zCenter - AUDITORIUM.rowDepth / 2;

        return (
          <group key={rowLabel}>
            {/* Solid carpeted stadium tier */}
            <mesh position={[0, floorY - tierHeight / 2, adjustedZ]} receiveShadow>
              <boxGeometry args={[tierWidth, tierHeight, depth]} />
              <meshStandardMaterial
                map={carpetMaps.map}
                normalMap={carpetMaps.normalMap}
                normalScale={CARPET_NORMAL_SCALE}
                roughnessMap={carpetMaps.roughnessMap}
                color="#333742"
                roughness={0.94}
                metalness={0.03}
              />
            </mesh>

            {/* Left & Right outer staircases with crisp glowing horizontal white LED step bars */}
            {rowIndex > 0 &&
              [AUDITORIUM.leftStairX, AUDITORIUM.rightStairX].map((sx, idx) => (
                <group key={idx}>
                  {/* Main tier step bright white LED nose (toneMapped=false for selective bloom!) */}
                  <mesh position={[sx, floorY - 0.012, frontEdgeZ - 0.012]}>
                    <boxGeometry args={[AUDITORIUM.stairWidth - 0.16, 0.022, 0.024]} />
                    <meshBasicMaterial color={[1.45, 1.48, 1.55]} toneMapped={false} />
                  </mesh>

                  {/* Intermediate stair tread */}
                  <mesh
                    position={[
                      sx,
                      floorY - AUDITORIUM.rowStepY * 0.75,
                      frontEdgeZ - 0.3,
                    ]}
                  >
                    <boxGeometry
                      args={[
                        AUDITORIUM.stairWidth - 0.04,
                        AUDITORIUM.rowStepY * 0.5,
                        0.6,
                      ]}
                    />
                    <meshStandardMaterial color="#181A22" roughness={0.92} />
                  </mesh>

                  {/* Intermediate step LED nose */}
                  <mesh
                    position={[
                      sx,
                      floorY - AUDITORIUM.rowStepY * 0.5 - 0.012,
                      frontEdgeZ - 0.605,
                    ]}
                  >
                    <boxGeometry args={[AUDITORIUM.stairWidth - 0.16, 0.02, 0.022]} />
                    <meshBasicMaterial color={[1.25, 1.28, 1.35]} toneMapped={false} />
                  </mesh>
                </group>
              ))}

            {/* Subtle stair edge guide rails along inner & outer stair borders */}
            {[
              AUDITORIUM.leftStairX - AUDITORIUM.stairWidth / 2 + 0.03,
              AUDITORIUM.leftStairX + AUDITORIUM.stairWidth / 2 - 0.03,
              AUDITORIUM.rightStairX - AUDITORIUM.stairWidth / 2 + 0.03,
              AUDITORIUM.rightStairX + AUDITORIUM.stairWidth / 2 - 0.03,
            ].map((runnerX, idx) => (
              <mesh key={idx} position={[runnerX, floorY + 0.008, zCenter]}>
                <boxGeometry args={[0.016, 0.012, AUDITORIUM.rowDepth - 0.06]} />
                <meshBasicMaterial color="#7C8596" />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================= INWARD-FACING DARK ARCHITECTURAL ENCLOSURE ================= */}
      {/* Front wall behind screen */}
      <mesh position={[0, AUDITORIUM.ceilingY / 2, AUDITORIUM.roomFrontZ]}>
        <planeGeometry args={[AUDITORIUM.roomWidth + 0.4, AUDITORIUM.ceilingY + 1]} />
        <meshStandardMaterial color="#06070A" roughness={0.96} />
      </mesh>

      {/* Back wall (faces -Z into auditorium) */}
      <mesh
        position={[0, AUDITORIUM.ceilingY / 2, AUDITORIUM.roomBackZ]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[AUDITORIUM.roomWidth + 0.4, AUDITORIUM.ceilingY + 1]} />
        <meshStandardMaterial color="#090B0F" roughness={0.94} />
      </mesh>

      {/* Dual glowing cool-blue square projection booth windows high on back wall (iconic video detail!) */}
      {[-0.65, 0.65].map((wx, idx) => (
        <group key={idx} position={[wx, topRowY + 3.45, AUDITORIUM.roomBackZ - 0.05]}>
          <mesh>
            <boxGeometry args={[0.68, 0.56, 0.06]} />
            <meshStandardMaterial color="#0A0C12" roughness={0.5} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, -0.035]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.56, 0.44]} />
            <meshBasicMaterial color={[0.42, 0.78, 1.45]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Left Wall */}
      <mesh
        position={[-halfRoomW, AUDITORIUM.ceilingY / 2, roomCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomLength + 0.4, AUDITORIUM.ceilingY + 1]} />
        <meshStandardMaterial color="#0B0D12" roughness={0.92} />
      </mesh>

      {/* Right Wall */}
      <mesh
        position={[halfRoomW, AUDITORIUM.ceilingY / 2, roomCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomLength + 0.4, AUDITORIUM.ceilingY + 1]} />
        <meshStandardMaterial color="#0B0D12" roughness={0.92} />
      </mesh>

      {/* Ceiling */}
      <mesh
        position={[0, AUDITORIUM.ceilingY, roomCenterZ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[AUDITORIUM.roomWidth + 0.4, roomLength + 0.4]} />
        <meshStandardMaterial color="#06070A" roughness={0.96} />
      </mesh>

      {/* Dark vertical acoustic wall pilasters */}
      {wallPilasterZs.map((z, i) => (
        <group key={i}>
          <mesh position={[-halfRoomW + 0.14, 5.2, z]}>
            <boxGeometry args={[0.24, 9.8, 0.34]} />
            <meshStandardMaterial color="#10131A" roughness={0.86} metalness={0.12} />
          </mesh>
          <mesh position={[halfRoomW - 0.14, 5.2, z]}>
            <boxGeometry args={[0.24, 9.8, 0.34]} />
            <meshStandardMaterial color="#10131A" roughness={0.86} metalness={0.12} />
          </mesh>
        </group>
      ))}

      {/* ================= ICONIC UP-DOWN HOURGLASS ARCHITECTURAL WALL SCONCES ================= */}
      {sconceConfigs.map((sc, idx) => (
        <group key={idx}>
          {/* Left Wall Sconce Housing + Up-Down Hourglass Light Cone */}
          <group position={[-halfRoomW + 0.06, sc.y, sc.z]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0, 0.06]}>
              <boxGeometry args={[0.16, 0.36, 0.12]} />
              <meshStandardMaterial color="#12141B" roughness={0.45} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.185, 0.06]}>
              <boxGeometry args={[0.13, 0.015, 0.09]} />
              <meshBasicMaterial color={[1.6, 1.56, 1.48]} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.185, 0.06]}>
              <boxGeometry args={[0.13, 0.015, 0.09]} />
              <meshBasicMaterial color={[1.6, 1.56, 1.48]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.015]}>
              <planeGeometry args={[2.1, 4.6]} />
              <meshBasicMaterial
                ref={(el) => {
                  sconceBeamMatsRef.current[idx * 2] = el;
                }}
                map={sconceBeamTex}
                transparent
                opacity={0.92}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Right Wall Sconce Housing + Up-Down Hourglass Light Cone */}
          <group position={[halfRoomW - 0.06, sc.y, sc.z]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, 0, 0.06]}>
              <boxGeometry args={[0.16, 0.36, 0.12]} />
              <meshStandardMaterial color="#12141B" roughness={0.45} metalness={0.55} />
            </mesh>
            <mesh position={[0, 0.185, 0.06]}>
              <boxGeometry args={[0.13, 0.015, 0.09]} />
              <meshBasicMaterial color={[1.6, 1.56, 1.48]} toneMapped={false} />
            </mesh>
            <mesh position={[0, -0.185, 0.06]}>
              <boxGeometry args={[0.13, 0.015, 0.09]} />
              <meshBasicMaterial color={[1.6, 1.56, 1.48]} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, 0.015]}>
              <planeGeometry args={[2.1, 4.6]} />
              <meshBasicMaterial
                ref={(el) => {
                  sconceBeamMatsRef.current[idx * 2 + 1] = el;
                }}
                map={sconceBeamTex}
                transparent
                opacity={0.92}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      ))}

      {/* ================= DYNAMIC DIMMING HOUSE LIGHTS ================= */}
      <ambientLight ref={ambientRef} intensity={0.48} color="#DCE4F2" />
      <hemisphereLight ref={hemiRef} args={['#64748B', '#141210', 0.72]} />

      {/* Crisp overhead front & rim directional lights so glossy leather front cushions & headrests gleam! */}
      <directionalLight
        ref={keyDirRef}
        position={[4.5, 10.5, -5.8]}
        intensity={1.35}
        color="#F8FAFC"
      />
      <directionalLight
        ref={rimDirRef}
        position={[-5.5, 9.2, 4.5]}
        intensity={0.78}
        color="#E2E8F0"
      />

      {/* Side sconce fill point lights along left & right aisles */}
      {[
        [-6.0, 5.2, -1.2],
        [6.0, 5.2, -1.2],
        [-6.0, 6.2, 4.5],
        [6.0, 6.2, 4.5],
      ].map(([lx, ly, lz], i) => (
        <pointLight
          key={i}
          ref={(el) => {
            wallLightRefs.current[i] = el;
          }}
          position={[lx, ly, lz]}
          intensity={22}
          distance={16}
          decay={2}
          color="#F5F2EB"
        />
      ))}
    </group>
  );
}
