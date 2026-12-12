import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VENUE } from '../../data/venueLayout';
import { createLightOakTexture } from '../../utils/venueTextures';

/**
 * Creates the stage platform shape with a gentle curved forward thrust apron.
 */
function createStageDeckGeometry(
  width: number,
  depth: number,
  thrustDepth: number,
  height: number
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const shape = new THREE.Shape();

  // Shape coordinates: x = world X, y = -world Z (so after rotateX(-PI/2), +y -> -Z back, -y -> +Z front)
  // Actually let's draw in XZ directly via rotateX(PI/2): shape (x, y) -> (x, 0, y)
  shape.moveTo(-hw, -depth / 2); // back-left
  shape.lineTo(hw, -depth / 2); // back-right
  shape.lineTo(hw, depth / 2); // front-right corner
  // Gentle curved thrust apron projecting toward audience (+Z)
  shape.quadraticCurveTo(0, depth / 2 + thrustDepth * 2, -hw, depth / 2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 36,
  });
  // Rotate so extrusion goes downward from y = 0 to y = -height
  geo.rotateX(Math.PI / 2);
  return geo;
}

export function MainStage() {
  const stageOak = useMemo(() => createLightOakTexture(5, 3), []);
  const slatOak = useMemo(() => createLightOakTexture(1, 4), []);

  const deckGeo = useMemo(
    () =>
      createStageDeckGeometry(
        VENUE.stageWidth,
        VENUE.stageDepth,
        1.15,
        VENUE.stageHeight
      ),
    []
  );

  // Subtle animated light strips along the geometric backdrop
  const lightBarRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const stageWashRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    return () => {
      stageOak.dispose();
      slatOak.dispose();
      deckGeo.dispose();
    };
  }, [stageOak, slatOak, deckGeo]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    lightBarRefs.current.forEach((mat, i) => {
      if (!mat) return;
      const wave = 0.5 + 0.5 * Math.sin(t * 1.15 - i * 0.55);
      // Warm ivory to muted gold subtle architectural shimmer
      mat.color.setRGB(
        0.95 + 0.05 * wave,
        0.84 + 0.1 * wave,
        0.58 + 0.25 * wave
      );
    });
    if (stageWashRef.current) {
      stageWashRef.current.intensity = 18 + Math.sin(t * 0.8) * 2.5;
    }
  });

  const stageCenterZ = (VENUE.stageBackZ + VENUE.stageFrontZ) / 2; // -8.8
  const deckTopY = VENUE.stageHeight;

  // Vertical acoustic oak slats across stage back wall
  const backdropSlats = useMemo(() => {
    const xs: number[] = [];
    for (let x = -7.2; x <= 7.2; x += 0.45) {
      xs.push(Number(x.toFixed(2)));
    }
    return xs;
  }, []);

  // Wedge stage monitors arranged along the curved thrust front edge
  const monitors = [
    { x: -4.2, z: -5.28, rotY: 0.24 },
    { x: -2.1, z: -4.92, rotY: 0.1 },
    { x: 0.0, z: -4.78, rotY: 0 },
    { x: 2.1, z: -4.92, rotY: -0.1 },
    { x: 4.2, z: -5.28, rotY: -0.24 },
  ];

  // Subtle vertical animated architectural light strips integrated into backdrop
  const accentStripXs = [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4];

  return (
    <group>
      {/* Main Elevated Stage Platform + Curved Thrust Apron */}
      <mesh
        geometry={deckGeo}
        position={[0, deckTopY, stageCenterZ]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          map={stageOak}
          color="#E7D3B5"
          roughness={0.58}
          metalness={0.04}
        />
      </mesh>

      {/* Crisp white architectural front fascia trim skirt */}
      <mesh position={[0, deckTopY * 0.46, VENUE.stageFrontZ + 0.05]}>
        <cylinderGeometry
          args={[
            VENUE.stageWidth * 0.505,
            VENUE.stageWidth * 0.505,
            deckTopY * 0.9,
            40,
            1,
            true,
            -Math.PI * 0.22,
            Math.PI * 0.44,
          ]}
        />
        <meshStandardMaterial
          color="#F8FAFC"
          roughness={0.78}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Side stage access stairs (left & right of stage apron) */}
      {[-8.3, 8.3].map((sx, idx) => (
        <group key={idx} position={[sx, 0, -5.85]}>
          {[0, 1, 2, 3].map((step) => (
            <mesh
              key={step}
              position={[0, (step + 0.5) * 0.25, -step * 0.34]}
              receiveShadow
            >
              <boxGeometry args={[1.1, 0.25, 0.34]} />
              <meshStandardMaterial color="#E5E7EB" roughness={0.85} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Clean Geometric Architectural Stage Backdrop */}
      <group position={[0, deckTopY, VENUE.stageBackZ - 0.1]}>
        {/* Bright off-white recessed acoustic backing wall */}
        <mesh position={[0, 4.4, -0.35]} receiveShadow>
          <boxGeometry args={[16.8, 8.8, 0.2]} />
          <meshStandardMaterial color="#F1F5F9" roughness={0.88} />
        </mesh>

        {/* Warm light-oak acoustic vertical wood slats */}
        {backdropSlats.map((x, idx) => {
          // Gentle architectural wave in slat depth for sculptural daylight shadows
          const depthOffset = Math.cos((x / 7.2) * Math.PI * 0.5) * 0.18;
          return (
            <mesh
              key={idx}
              position={[x, 4.2, -0.1 + depthOffset]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.16, 8.2, 0.22]} />
              <meshStandardMaterial
                map={slatOak}
                color="#DEC29B"
                roughness={0.68}
                metalness={0.03}
              />
            </mesh>
          );
        })}

        {/* Faceted crisp-white geometric acoustic wing reflectors framing stage */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 8.15, 4.3, 1.8]}
            rotation={[0, -side * 0.28, 0]}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.24, 8.6, 3.8]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.82} />
            </mesh>
            {/* Warm wood accent edge */}
            <mesh position={[-side * 0.14, 0, 1.88]}>
              <boxGeometry args={[0.08, 8.4, 0.12]} />
              <meshStandardMaterial color="#D4B489" roughness={0.65} />
            </mesh>
          </group>
        ))}

        {/* Subtle animated linear architectural lighting strips */}
        {accentStripXs.map((x, i) => (
          <mesh key={i} position={[x, 4.15, 0.12]}>
            <boxGeometry args={[0.045, 7.4, 0.03]} />
            <meshBasicMaterial
              ref={(el) => {
                lightBarRefs.current[i] = el;
              }}
              color="#F5DFAA"
            />
          </mesh>
        ))}

        {/* Clean horizontal floating architectural header beam */}
        <mesh position={[0, 8.35, 0.45]} castShadow>
          <boxGeometry args={[16.2, 0.34, 0.9]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
        </mesh>
      </group>

      {/* Suspended Overhead Stage Acoustic Canopy & Architectural Light Rig */}
      <group position={[0, 8.7, -7.8]}>
        {/* Sculptural white acoustic reflector clouds */}
        {[-4.2, 0, 4.2].map((cx, idx) => (
          <mesh
            key={idx}
            position={[cx, 0.55, idx === 1 ? -0.35 : 0.1]}
            rotation={[0.14, 0, 0]}
            castShadow
          >
            <boxGeometry args={[3.8, 0.12, 2.3]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.72} />
          </mesh>
        ))}

        {/* Slim brushed-aluminum architectural spotlight truss bar */}
        <mesh position={[0, -0.1, 1.25]}>
          <boxGeometry args={[13.6, 0.08, 0.08]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.35} metalness={0.65} />
        </mesh>

        {/* Minimalist architectural spotlight cans */}
        {[-5.2, -3.1, -1.0, 1.0, 3.1, 5.2].map((lx, idx) => (
          <group key={idx} position={[lx, -0.26, 1.25]} rotation={[0.42, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.09, 0.11, 0.28, 12]} />
              <meshStandardMaterial color="#E2E8F0" roughness={0.4} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.145, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.085, 12]} />
              <meshBasicMaterial color="#FFF6DA" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Minimalist Stage Monitors along the Curved Apron */}
      {monitors.map((m, idx) => (
        <group
          key={idx}
          position={[m.x, deckTopY + 0.11, m.z]}
          rotation={[0, m.rotY, 0]}
        >
          <mesh rotation={[-0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.52, 0.22, 0.34]} />
            <meshStandardMaterial color="#27272A" roughness={0.78} metalness={0.18} />
          </mesh>
        </group>
      ))}

      {/* Minimalist Stage Centerpiece for Clear Depth & Human Scale */}
      {/* 1. Soloist microphone stand at center-front of thrust */}
      <group position={[0.2, deckTopY, -6.4]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.014, 0.016, 1.52, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0, 1.56, 0.04]} rotation={[0.5, 0, 0]}>
          <capsuleGeometry args={[0.025, 0.09, 6, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.6} />
        </mesh>
      </group>

      {/* 2. Sleek Concert Grand Piano Silhouette (left-center stage) */}
      <group position={[-2.4, deckTopY, -8.35]} rotation={[0, 0.42, 0]}>
        {/* Piano rim body */}
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.32, 2.2]} />
          <meshStandardMaterial color="#18181B" roughness={0.22} metalness={0.35} />
        </mesh>
        {/* Rounded tail */}
        <mesh position={[0.1, 0.86, -1.1]} castShadow>
          <cylinderGeometry args={[0.68, 0.68, 0.32, 20]} />
          <meshStandardMaterial color="#18181B" roughness={0.22} metalness={0.35} />
        </mesh>
        {/* Open angled lid */}
        <mesh position={[-0.25, 1.32, -0.15]} rotation={[0, 0, -0.46]} castShadow>
          <boxGeometry args={[1.45, 0.04, 2.15]} />
          <meshStandardMaterial color="#18181B" roughness={0.18} metalness={0.4} />
        </mesh>
        {/* Lid prop stick */}
        <mesh position={[0.38, 1.24, -0.1]} rotation={[0, 0, -0.2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.65, 8]} />
          <meshStandardMaterial color="#D4A338" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Keyboard ivory strip */}
        <mesh position={[0, 0.78, 1.12]}>
          <boxGeometry args={[1.28, 0.06, 0.24]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
        </mesh>
        {/* Three sleek legs */}
        {[
          [-0.6, 0.36, 0.85],
          [0.6, 0.36, 0.85],
          [0.05, 0.36, -1.35],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.045, 0.032, 0.72, 10]} />
            <meshStandardMaterial color="#18181B" roughness={0.3} metalness={0.3} />
          </mesh>
        ))}
        {/* Pianist bench */}
        <mesh position={[0, 0.48, 1.65]} castShadow>
          <boxGeometry args={[0.72, 0.09, 0.34]} />
          <meshStandardMaterial color="#1E293B" roughness={0.75} />
        </mesh>
        {[
          [-0.28, 0.24, 1.54],
          [0.28, 0.24, 1.54],
          [-0.28, 0.24, 1.76],
          [0.28, 0.24, 1.76],
        ].map(([bx, by, bz], idx) => (
          <mesh key={idx} position={[bx, by, bz]}>
            <boxGeometry args={[0.04, 0.48, 0.04]} />
            <meshStandardMaterial color="#18181B" roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* 3. Subtle acoustic string / ensemble music stands (right-center) */}
      {[
        [2.2, -8.4, -0.35],
        [3.4, -7.8, -0.45],
      ].map(([mx, mz, mrot], idx) => (
        <group key={idx} position={[mx, deckTopY, mz]} rotation={[0, mrot, 0]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.016, 0.02, 1.1, 8]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 1.12, 0]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.46, 0.32, 0.02]} />
            <meshStandardMaterial color="#1E293B" roughness={0.6} />
          </mesh>
          {/* Sheet music */}
          <mesh position={[0, 1.13, 0.015]} rotation={[-0.45, 0, 0]}>
            <planeGeometry args={[0.38, 0.26]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Warm bright architectural stage wash light */}
      <pointLight
        ref={stageWashRef}
        position={[0, 6.4, -7.2]}
        intensity={18}
        distance={18}
        decay={1.8}
        color="#FFF5E1"
      />
    </group>
  );
}
