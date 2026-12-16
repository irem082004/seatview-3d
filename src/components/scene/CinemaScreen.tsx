import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { AUDITORIUM, BookingStage } from '../../data/cinemaLayout';

interface CinemaScreenProps {
  stage: BookingStage;
}

function createCurvedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  segmentsX = 48
): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  const arcAngle = width / radius;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= 1; iy++) {
    const v = iy;
    const y = (iy - 0.5) * height;
    for (let ix = 0; ix <= segmentsX; ix++) {
      const u = ix / segmentsX;
      const theta = (u - 0.5) * arcAngle;
      const x = Math.sin(theta) * radius;
      const z = radius - Math.cos(theta) * radius;
      positions.push(x, y, z);
      normals.push(-Math.sin(theta), 0, Math.cos(theta));
      uvs.push(u, v);
    }
  }

  const rowStride = segmentsX + 1;
  for (let ix = 0; ix < segmentsX; ix++) {
    const a = ix;
    const b = ix + 1;
    const c = ix + rowStride;
    const d = ix + 1 + rowStride;
    indices.push(a, b, d);
    indices.push(a, d, c);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

export function CinemaScreen({ stage }: CinemaScreenProps) {
  const fallbackStill = useTexture('/textures/cinema_scene.png');
  fallbackStill.colorSpace = THREE.SRGBColorSpace;

  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(
    null
  );
  const screenMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const bounceCenterRef = useRef<THREE.PointLight>(null);
  const bounceLeftRef = useRef<THREE.PointLight>(null);
  const bounceRightRef = useRef<THREE.PointLight>(null);
  const brightnessRef = useRef(0.75);

  // Real local 720p MP4 movie trailer played via HTML5 <video> + THREE.VideoTexture
  useEffect(() => {
    const video = document.createElement('video');
    video.src = '/media/cinema_trailer.mp4';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';

    let vTex: THREE.VideoTexture | null = null;
    let disposed = false;

    const activateVideo = () => {
      if (disposed || vTex) return;
      vTex = new THREE.VideoTexture(video);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      vTex.generateMipmaps = false;
      setVideoTexture(vTex);
    };

    video.addEventListener('canplay', activateVideo);
    video.play().catch(() => {
      // Autoplay fallback: retry on first pointer interaction
      const unlock = () => {
        video.play().catch(() => {});
        window.removeEventListener('pointerdown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
    });

    return () => {
      disposed = true;
      video.removeEventListener('canplay', activateVideo);
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (vTex) vTex.dispose();
    };
  }, []);

  const screenGeo = useMemo(
    () =>
      createCurvedScreenGeometry(
        AUDITORIUM.screenWidth,
        AUDITORIUM.screenHeight,
        AUDITORIUM.screenCurveRadius,
        48
      ),
    []
  );

  const frameGeo = useMemo(
    () =>
      createCurvedScreenGeometry(
        AUDITORIUM.screenWidth + 0.65,
        AUDITORIUM.screenHeight + 0.56,
        AUDITORIUM.screenCurveRadius + 0.08,
        48
      ),
    []
  );

  useEffect(() => {
    return () => {
      screenGeo.dispose();
      frameGeo.dispose();
    };
  }, [screenGeo, frameGeo]);

  // Smoothly brighten screen & dynamic movie reflection when sitting in POV/Ticket mode
  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const isMovieMode =
      stage === 'pov' || stage === 'ticket' || stage === 'checkout';

    const targetB = isMovieMode ? 1.08 : 0.72;
    brightnessRef.current = THREE.MathUtils.lerp(
      brightnessRef.current,
      targetB,
      1 - Math.exp(-3.4 * dt)
    );
    const b = brightnessRef.current;

    if (screenMatRef.current) {
      screenMatRef.current.color.setRGB(b, b, b);
    }

    // Dynamic projector flicker & color shift reflecting onto glossy leather seat headrests!
    const flicker =
      0.92 + 0.08 * Math.sin(t * 2.9) + 0.06 * Math.cos(t * 1.15);
    const warmShift = 0.5 + 0.5 * Math.sin(t * 0.45);
    const lr = 0.8 + 0.16 * warmShift;
    const lg = 0.85 + 0.08 * warmShift;
    const lb = 0.96 - 0.14 * warmShift;

    const lightMult = isMovieMode ? 22 : 9;
    if (bounceCenterRef.current) {
      bounceCenterRef.current.intensity = lightMult * flicker;
      bounceCenterRef.current.color.setRGB(lr, lg, lb);
    }
    if (bounceLeftRef.current) {
      bounceLeftRef.current.intensity = lightMult * 0.52 * flicker;
      bounceLeftRef.current.color.setRGB(lr, lg, lb);
    }
    if (bounceRightRef.current) {
      bounceRightRef.current.intensity = lightMult * 0.52 * flicker;
      bounceRightRef.current.color.setRGB(lr, lg, lb);
    }
  });

  return (
    <group position={[0, AUDITORIUM.screenCenterY, AUDITORIUM.screenApexZ]}>
      {/* Deep matte black cinema velvet masking frame */}
      <mesh geometry={frameGeo} position={[0, 0, -0.09]}>
        <meshStandardMaterial color="#040507" roughness={0.96} metalness={0.04} />
      </mesh>

      {/* Main Curved Playing Cinema Screen (Real 720p VideoTexture!) */}
      <mesh geometry={screenGeo}>
        <meshBasicMaterial
          ref={screenMatRef}
          map={videoTexture ?? fallbackStill}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle architectural dark stage skirt beneath screen */}
      <mesh position={[0, -AUDITORIUM.screenHeight / 2 - 0.72, 0.35]}>
        <boxGeometry args={[AUDITORIUM.screenWidth + 1.8, 1.15, 1.35]} />
        <meshStandardMaterial color="#0A0B0F" roughness={0.92} />
      </mesh>

      {/* Dynamic movie light bounce onto glossy leather VIP recliners */}
      <pointLight
        ref={bounceCenterRef}
        position={[0, -0.2, 2.8]}
        distance={22}
        decay={1.65}
        intensity={18}
        color="#DDE8F7"
      />
      <pointLight
        ref={bounceLeftRef}
        position={[-4.5, -0.1, 3.0]}
        distance={16}
        decay={1.8}
        intensity={9}
        color="#D5E3F5"
      />
      <pointLight
        ref={bounceRightRef}
        position={[4.5, -0.1, 3.0]}
        distance={16}
        decay={1.8}
        intensity={9}
        color="#E5E1D8"
      />
    </group>
  );
}
