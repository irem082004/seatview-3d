import { useEffect, useMemo } from 'react';
import { BALCONY_ROWS, ORCHESTRA_ROWS, VENUE } from '../../data/venueLayout';
import {
  createArchitecturalFloorTexture,
  createBrightRowMarkerTexture,
  createLightOakTexture,
} from '../../utils/venueTextures';

/**
 * Bright, Airy Modern Architectural Concert & Performance Hall:
 * - Off-white architectural concrete walls & daylight ceiling coves
 * - Warm light-oak vertical acoustic wall slats
 * - Light-grey matte terrazzo tiered floors (Alt Salon A-H + Balkon K-N)
 * - Cantilevered Balkon with transparent architectural glass safety railing & oak top rail
 */
export function ConcertHall() {
  const floorTexture = useMemo(() => createArchitecturalFloorTexture(), []);
  const wallOakTexture = useMemo(() => createLightOakTexture(1, 3), []);

  const orchestraMarkers = useMemo(
    () => ORCHESTRA_ROWS.map((letter) => createBrightRowMarkerTexture(letter)),
    []
  );
  const balconyMarkers = useMemo(
    () => BALCONY_ROWS.map((letter) => createBrightRowMarkerTexture(letter)),
    []
  );

  useEffect(() => {
    return () => {
      floorTexture.dispose();
      wallOakTexture.dispose();
      orchestraMarkers.forEach((t) => t.dispose());
      balconyMarkers.forEach((t) => t.dispose());
    };
  }, [floorTexture, wallOakTexture, orchestraMarkers, balconyMarkers]);

  const halfRoomW = VENUE.roomWidth / 2;
  const roomLength = VENUE.roomBackZ - VENUE.roomFrontZ;
  const roomCenterZ = (VENUE.roomFrontZ + VENUE.roomBackZ) / 2;

  // Vertical warm oak acoustic slat positions along left & right side walls
  const wallSlatZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = -6.8; z <= 10.6; z += 0.56) {
      zs.push(Number(z.toFixed(2)));
    }
    return zs;
  }, []);

  // Architectural ceiling daylight acoustic baffles
  const ceilingBaffleZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = -9.5; z <= 10.2; z += 2.3) {
      zs.push(z);
    }
    return zs;
  }, []);

  // Balcony glass balustrade post X coordinates
  const balconyHalfW = VENUE.balconyWidth / 2;
  const glassPostXs = useMemo(() => {
    const xs: number[] = [];
    const count = 10;
    for (let i = 0; i <= count; i++) {
      xs.push(-balconyHalfW + (i / count) * VENUE.balconyWidth);
    }
    return xs;
  }, [balconyHalfW]);

  const balconyDepthTotal = VENUE.roomBackZ - VENUE.balconyEdgeZ;
  const balconyCenterZ = (VENUE.balconyEdgeZ + VENUE.roomBackZ) / 2;

  return (
    <group>
      {/* Front flat orchestra foyer floor between stage and Row A */}
      <mesh position={[0, -0.06, -4.4]} receiveShadow>
        <boxGeometry args={[VENUE.roomWidth - 0.1, 0.12, 4.6]} />
        <meshStandardMaterial
          map={floorTexture}
          color="#EAECEF"
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* ================= ALT SALON (Main Tier: A–H) ================= */}
      {ORCHESTRA_ROWS.map((rowLabel, rowIndex) => {
        const floorY = rowIndex * VENUE.orchestraRowStepY;
        const zCenter = VENUE.orchestraFirstRowZ + rowIndex * VENUE.orchestraRowDepth;
        const isLast = rowIndex === ORCHESTRA_ROWS.length - 1;
        const depth = isLast
          ? VENUE.roomBackZ - (zCenter - VENUE.orchestraRowDepth / 2)
          : VENUE.orchestraRowDepth + 0.02;
        const adjustedZ = isLast
          ? zCenter - VENUE.orchestraRowDepth / 2 + depth / 2
          : zCenter;
        const tierHeight = floorY + 0.3;
        const frontEdgeZ = zCenter - VENUE.orchestraRowDepth / 2;

        return (
          <group key={rowLabel}>
            {/* Solid tiered concrete/terrazzo floor */}
            <mesh position={[0, floorY - tierHeight / 2, adjustedZ]} receiveShadow>
              <boxGeometry args={[VENUE.roomWidth - 0.1, tierHeight, depth]} />
              <meshStandardMaterial
                map={floorTexture}
                color="#E8EBF0"
                roughness={0.88}
                metalness={0.02}
              />
            </mesh>

            {/* Clean brushed-metal stair nosing + warm subtle step accent in both aisles */}
            {rowIndex > 0 && (
              <>
                {[VENUE.leftAisleX, VENUE.rightAisleX].map((aisleX, idx) => (
                  <group key={idx}>
                    {/* Brushed aluminum step nose */}
                    <mesh position={[aisleX, floorY - 0.008, frontEdgeZ - 0.008]}>
                      <boxGeometry args={[VENUE.aisleWidth - 0.08, 0.022, 0.03]} />
                      <meshStandardMaterial
                        color="#94A3B8"
                        roughness={0.35}
                        metalness={0.55}
                      />
                    </mesh>
                    {/* Subtle warm brass accent inlay */}
                    <mesh position={[aisleX, floorY - 0.024, frontEdgeZ - 0.012]}>
                      <boxGeometry args={[VENUE.aisleWidth - 0.18, 0.012, 0.012]} />
                      <meshBasicMaterial color="#D4A338" />
                    </mesh>
                  </group>
                ))}
              </>
            )}

            {/* Crisp white architectural row letter markers in both aisles */}
            {[VENUE.leftAisleX, VENUE.rightAisleX].map((aisleX, idx) => (
              <mesh
                key={idx}
                position={[aisleX, floorY + 0.005, zCenter]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[0.24, 0.24]} />
                <meshBasicMaterial
                  map={orchestraMarkers[rowIndex]}
                  transparent
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================= BALKON / ÜST TERAS (Upper Tier: K–N) ================= */}
      <group>
        {/* Main cantilevered white architectural balcony slab */}
        <mesh
          position={[
            0,
            VENUE.balconyBaseY - VENUE.balconySoffitThickness / 2,
            balconyCenterZ,
          ]}
          castShadow
          receiveShadow
        >
          <boxGeometry
            args={[
              VENUE.balconyWidth,
              VENUE.balconySoffitThickness,
              balconyDepthTotal,
            ]}
          />
          <meshStandardMaterial color="#F8FAFC" roughness={0.8} metalness={0.02} />
        </mesh>

        {/* Warm oak architectural soffit panel underneath the balcony overhang */}
        <mesh
          position={[
            0,
            VENUE.balconyBaseY - VENUE.balconySoffitThickness - 0.01,
            balconyCenterZ,
          ]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[VENUE.balconyWidth - 0.3, balconyDepthTotal - 0.3]} />
          <meshStandardMaterial
            map={wallOakTexture}
            color="#E1C6A0"
            roughness={0.72}
          />
        </mesh>

        {/* Clean sculpted white balcony front fascia band */}
        <mesh
          position={[
            0,
            VENUE.balconyBaseY - VENUE.balconySoffitThickness * 0.4 + 0.06,
            VENUE.balconyEdgeZ - 0.02,
          ]}
          castShadow
        >
          <boxGeometry args={[VENUE.balconyWidth + 0.04, 0.56, 0.12]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.72} />
        </mesh>

        {/* Subtle warm wood ribbon accent along balcony front fascia */}
        <mesh
          position={[0, VENUE.balconyBaseY - 0.14, VENUE.balconyEdgeZ - 0.085]}
        >
          <boxGeometry args={[VENUE.balconyWidth - 0.2, 0.06, 0.025]} />
          <meshStandardMaterial color="#C89E66" roughness={0.55} />
        </mesh>

        {/* Sleek architectural side support piers connecting balcony to hall floor */}
        {[-balconyHalfW + 0.25, balconyHalfW - 0.25].map((px, idx) => (
          <mesh
            key={idx}
            position={[px, VENUE.balconyBaseY / 2, VENUE.balconyEdgeZ + 1.8]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.42, VENUE.balconyBaseY, 0.65]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.82} />
          </mesh>
        ))}

        {/* Balcony side walls (left & right wing edges) */}
        {[-balconyHalfW, balconyHalfW].map((sx, idx) => (
          <mesh
            key={idx}
            position={[sx, VENUE.balconyBaseY + 1.15, balconyCenterZ]}
          >
            <boxGeometry args={[0.14, 2.3, balconyDepthTotal]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.82} />
          </mesh>
        ))}

        {/* 4 Steeply Elevated Balcony Tiers (K–N) */}
        {BALCONY_ROWS.map((rowLabel, rowIndex) => {
          const floorY = VENUE.balconyBaseY + rowIndex * VENUE.balconyRowStepY;
          const zCenter = VENUE.balconyFirstRowZ + rowIndex * VENUE.balconyRowDepth;
          const isLast = rowIndex === BALCONY_ROWS.length - 1;
          const frontEdgeZ = zCenter - VENUE.balconyRowDepth / 2;
          const depth = isLast
            ? VENUE.roomBackZ - frontEdgeZ
            : VENUE.balconyRowDepth + 0.02;
          const adjustedZ = isLast ? frontEdgeZ + depth / 2 : zCenter;
          const riseAboveBase = floorY - VENUE.balconyBaseY;

          return (
            <group key={rowLabel}>
              {/* Tier platform above balcony base slab */}
              {riseAboveBase > 0.01 && (
                <mesh
                  position={[
                    0,
                    VENUE.balconyBaseY + riseAboveBase / 2,
                    adjustedZ,
                  ]}
                  receiveShadow
                >
                  <boxGeometry
                    args={[VENUE.balconyWidth - 0.16, riseAboveBase, depth]}
                  />
                  <meshStandardMaterial
                    map={floorTexture}
                    color="#E8EBF0"
                    roughness={0.86}
                  />
                </mesh>
              )}

              {/* Intermediate balcony stair step + brushed nosings in both aisles */}
              {rowIndex > 0 &&
                [VENUE.leftAisleX, VENUE.rightAisleX].map((aisleX, idx) => (
                  <group key={idx}>
                    {/* Intermediate half-step */}
                    <mesh
                      position={[
                        aisleX,
                        floorY - VENUE.balconyRowStepY * 0.75,
                        frontEdgeZ - 0.24,
                      ]}
                      receiveShadow
                    >
                      <boxGeometry
                        args={[
                          VENUE.aisleWidth - 0.06,
                          VENUE.balconyRowStepY * 0.5,
                          0.48,
                        ]}
                      />
                      <meshStandardMaterial color="#DFE4EC" roughness={0.86} />
                    </mesh>
                    {/* Top step nose */}
                    <mesh position={[aisleX, floorY - 0.01, frontEdgeZ - 0.01]}>
                      <boxGeometry args={[VENUE.aisleWidth - 0.1, 0.022, 0.028]} />
                      <meshStandardMaterial
                        color="#94A3B8"
                        roughness={0.35}
                        metalness={0.55}
                      />
                    </mesh>
                    {/* Half-step nose */}
                    <mesh
                      position={[
                        aisleX,
                        floorY - VENUE.balconyRowStepY * 0.5 - 0.01,
                        frontEdgeZ - 0.48,
                      ]}
                    >
                      <boxGeometry args={[VENUE.aisleWidth - 0.1, 0.02, 0.026]} />
                      <meshStandardMaterial
                        color="#94A3B8"
                        roughness={0.35}
                        metalness={0.55}
                      />
                    </mesh>
                  </group>
                ))}

              {/* Balcony row markers (K–N) */}
              {[VENUE.leftAisleX, VENUE.rightAisleX].map((aisleX, idx) => (
                <mesh
                  key={idx}
                  position={[aisleX, floorY + 0.006, zCenter]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <planeGeometry args={[0.24, 0.24]} />
                  <meshBasicMaterial
                    map={balconyMarkers[rowIndex]}
                    transparent
                  />
                </mesh>
              ))}
            </group>
          );
        })}

        {/* ================= TRANSPARENT GLASS SAFETY RAILING (BALCONY FRONT) ================= */}
        <group position={[0, VENUE.balconyBaseY, VENUE.balconyRailingZ]}>
          {/* Low crisp architectural white curb */}
          <mesh position={[0, VENUE.balconyCurbHeight / 2, 0]}>
            <boxGeometry
              args={[VENUE.balconyWidth, VENUE.balconyCurbHeight, 0.14]}
            />
            <meshStandardMaterial color="#FFFFFF" roughness={0.75} />
          </mesh>

          {/* Crystal-clear architectural tempered glass balustrade panel */}
          <mesh
            position={[
              0,
              VENUE.balconyCurbHeight + VENUE.balconyGlassHeight / 2,
              0,
            ]}
          >
            <boxGeometry
              args={[VENUE.balconyWidth - 0.12, VENUE.balconyGlassHeight, 0.022]}
            />
            <meshPhysicalMaterial
              color="#DCEAF7"
              transparent
              opacity={0.26}
              roughness={0.06}
              metalness={0.12}
              reflectivity={0.9}
              depthWrite={false}
            />
          </mesh>

          {/* Slim brushed-aluminum glass clamps / vertical stanchions */}
          {glassPostXs.map((px, idx) => (
            <mesh
              key={idx}
              position={[
                px,
                VENUE.balconyCurbHeight + VENUE.balconyGlassHeight / 2,
                0,
              ]}
            >
              <boxGeometry
                args={[0.032, VENUE.balconyGlassHeight + 0.04, 0.045]}
              />
              <meshStandardMaterial
                color="#CBD5E1"
                roughness={0.3}
                metalness={0.75}
              />
            </mesh>
          ))}

          {/* Sleek warm light-oak & brushed-metal top safety handrail */}
          <mesh
            position={[
              0,
              VENUE.balconyCurbHeight + VENUE.balconyGlassHeight + 0.025,
              0,
            ]}
          >
            <boxGeometry args={[VENUE.balconyWidth + 0.02, 0.048, 0.075]} />
            <meshStandardMaterial
              color="#CFAF82"
              roughness={0.48}
              metalness={0.08}
            />
          </mesh>
        </group>
      </group>

      {/* ================= BRIGHT ARCHITECTURAL ENCLOSURE ================= */}
      {/* Inward-facing off-white walls & ceiling so exterior orbit angles never occlude */}
      {/* Front Wall (behind stage) */}
      <mesh position={[0, VENUE.ceilingY / 2, VENUE.roomFrontZ]}>
        <planeGeometry args={[VENUE.roomWidth + 0.4, VENUE.ceilingY + 1]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.9} />
      </mesh>

      {/* Back Wall (faces -Z into hall) */}
      <mesh
        position={[0, VENUE.ceilingY / 2, VENUE.roomBackZ]}
        rotation={[0, Math.PI, 0]}
      >
        <planeGeometry args={[VENUE.roomWidth + 0.4, VENUE.ceilingY + 1]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.9} />
      </mesh>

      {/* Left Wall (faces +X into hall) */}
      <mesh
        position={[-halfRoomW, VENUE.ceilingY / 2, roomCenterZ]}
        rotation={[0, Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomLength + 0.4, VENUE.ceilingY + 1]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.88} />
      </mesh>

      {/* Right Wall (faces -X into hall) */}
      <mesh
        position={[halfRoomW, VENUE.ceilingY / 2, roomCenterZ]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[roomLength + 0.4, VENUE.ceilingY + 1]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.88} />
      </mesh>

      {/* Ceiling (faces -Y into hall) */}
      <mesh
        position={[0, VENUE.ceilingY, roomCenterZ]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[VENUE.roomWidth + 0.4, roomLength + 0.4]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
      </mesh>

      {/* Warm Light-Oak Vertical Acoustic Wall Slats along Left & Right Walls */}
      {wallSlatZs.map((z, i) => (
        <group key={i}>
          {/* Left wall oak slat */}
          <mesh position={[-halfRoomW + 0.1, 5.4, z]} receiveShadow>
            <boxGeometry args={[0.14, 9.2, 0.24]} />
            <meshStandardMaterial
              map={wallOakTexture}
              color="#DFC49C"
              roughness={0.68}
              metalness={0.03}
            />
          </mesh>
          {/* Right wall oak slat */}
          <mesh position={[halfRoomW - 0.1, 5.4, z]} receiveShadow>
            <boxGeometry args={[0.14, 9.2, 0.24]} />
            <meshStandardMaterial
              map={wallOakTexture}
              color="#DFC49C"
              roughness={0.68}
              metalness={0.03}
            />
          </mesh>
        </group>
      ))}

      {/* Crisp White Horizontal Architectural Gallery Bands on Side Walls */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (halfRoomW - 0.18), 10.2, 1.5]}>
            <boxGeometry args={[0.36, 0.42, 19.5]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.78} />
          </mesh>
          {/* Warm daylight indirect cove light strip */}
          <mesh position={[side * (halfRoomW - 0.24), 10.45, 1.5]}>
            <boxGeometry args={[0.06, 0.06, 18.8]} />
            <meshBasicMaterial color="#FFF7E6" />
          </mesh>
        </group>
      ))}

      {/* Sculpted Bright Ceiling Acoustic Baffles & Skylight Strips */}
      {ceilingBaffleZs.map((z, i) => (
        <group key={i} position={[0, VENUE.ceilingY - 0.32, z]}>
          <mesh>
            <boxGeometry args={[VENUE.roomWidth - 1.4, 0.26, 0.48]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.82} />
          </mesh>
          {/* Recessed warm architectural linear light along ceiling ribs */}
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[VENUE.roomWidth - 3.6, 0.03, 0.08]} />
            <meshBasicMaterial color="#FFFDF7" />
          </mesh>
        </group>
      ))}

      {/* Subtle glass-and-metal front orchestra modesty railing on outer wings */}
      {[-5.2, 5.2].map((rx, idx) => (
        <group key={idx} position={[rx, 0, VENUE.orchestraFirstRowZ - 0.72]}>
          <mesh position={[0, 0.4, 0]}>
            <boxGeometry args={[2.75, 0.72, 0.02]} />
            <meshPhysicalMaterial
              color="#DCEAF7"
              transparent
              opacity={0.22}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[2.8, 0.04, 0.055]} />
            <meshStandardMaterial color="#CFAF82" roughness={0.5} />
          </mesh>
          {[-1.36, 1.36].map((px, pi) => (
            <mesh key={pi} position={[px, 0.39, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.78, 8]} />
              <meshStandardMaterial
                color="#94A3B8"
                roughness={0.35}
                metalness={0.65}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
