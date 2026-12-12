import * as THREE from 'three';

/**
 * Generates a bright, warm light-oak architectural wood grain texture procedurally.
 */
export function createLightOakTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Warm Scandinavian light oak base
  ctx.fillStyle = '#D9BE98';
  ctx.fillRect(0, 0, width, height);

  let seed = 3107;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle plank bands
  const plankCount = 8;
  const plankH = height / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const shade = (rand() - 0.5) * 14;
    const r = Math.round(217 + shade);
    const g = Math.round(189 + shade * 0.85);
    const b = Math.round(150 + shade * 0.7);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(0, p * plankH, width, plankH);

    // Subtle plank seam
    ctx.fillStyle = 'rgba(135, 102, 64, 0.14)';
    ctx.fillRect(0, p * plankH, width, 1.5);
  }

  // Fine organic wood grain fibers
  for (let i = 0; i < 240; i++) {
    const y = rand() * height;
    const alpha = 0.04 + rand() * 0.08;
    const dark = rand() > 0.35;
    ctx.strokeStyle = dark
      ? `rgba(148, 112, 70, ${alpha.toFixed(3)})`
      : `rgba(248, 236, 214, ${(alpha * 0.9).toFixed(3)})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = (rand() - 0.5) * 8;
    ctx.bezierCurveTo(
      width * 0.33,
      y + wave,
      width * 0.66,
      y - wave,
      width,
      y + (rand() - 0.5) * 3
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a bright light-grey matte architectural terrazzo / concrete floor texture.
 */
export function createArchitecturalFloorTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E4E7EC';
  ctx.fillRect(0, 0, size, size);

  let seed = 7713;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Subtle architectural stone aggregate speckles
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.6;
    const light = rand() > 0.5;
    ctx.fillStyle = light
      ? 'rgba(255, 255, 255, 0.32)'
      : 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Very subtle architectural tile grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a clean white-and-charcoal architectural row marker badge for the bright aisles.
 */
export function createBrightRowMarkerTexture(letter: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(14, 14, size - 28, size - 28, 24);
  ctx.fill();

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '700 62px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
