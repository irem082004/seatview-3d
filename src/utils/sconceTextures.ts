import * as THREE from 'three';

/**
 * Generates the iconic up-and-down hourglass wall-sconce light beam texture
 * (sharp bright mouth near fixture, symmetrical flared upper & lower cones fading softly on dark walls).
 */
export function createHourglassSconceBeamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;

  const drawCone = (dir: -1 | 1) => {
    ctx.save();
    ctx.beginPath();
    // Narrow bright fixture aperture widening smoothly into architectural wall wash cone
    ctx.moveTo(cx - 10, cy + dir * 10);
    ctx.lineTo(cx + 10, cy + dir * 10);
    ctx.lineTo(cx + 118, cy + dir * (h * 0.48));
    ctx.lineTo(cx - 118, cy + dir * (h * 0.48));
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createRadialGradient(
      cx,
      cy + dir * 12,
      4,
      cx,
      cy + dir * (h * 0.16),
      h * 0.42
    );
    grad.addColorStop(0.0, 'rgba(255, 252, 245, 0.98)');
    grad.addColorStop(0.18, 'rgba(248, 244, 236, 0.72)');
    grad.addColorStop(0.45, 'rgba(224, 226, 234, 0.28)');
    grad.addColorStop(0.78, 'rgba(190, 198, 215, 0.06)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, dir < 0 ? 0 : cy, w, h / 2);
    ctx.restore();
  };

  drawCone(-1); // upward beam
  drawCone(1); // downward beam

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
