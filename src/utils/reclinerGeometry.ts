import * as THREE from 'three';

/**
 * Projects subdivided BoxGeometry vertices onto a smooth rounded super-box.
 */
function createRoundedSubdividedBox(
  width: number,
  height: number,
  depth: number,
  radius: number,
  segX: number,
  segY: number,
  segZ: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, segY, segZ);
  const pos = geo.attributes.position;

  const hx = width / 2;
  const hy = height / 2;
  const hz = depth / 2;
  const r = Math.min(radius, hx * 0.94, hy * 0.94, hz * 0.94);
  const ix = hx - r;
  const iy = hy - r;
  const iz = hz - r;

  const v = new THREE.Vector3();
  const clamped = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    clamped.set(
      THREE.MathUtils.clamp(v.x, -ix, ix),
      THREE.MathUtils.clamp(v.y, -iy, iy),
      THREE.MathUtils.clamp(v.z, -iz, iz)
    );
    const delta = v.clone().sub(clamped);
    if (delta.lengthSq() > 1e-8) {
      delta.normalize().multiplyScalar(r);
      v.copy(clamped).add(delta);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Chunky, overstuffed VIP leather recliner seat cushion + subtle extended chaise ottoman lip.
 * High-curvature glossy leather folds catch crisp white specular highlights from wall sconces!
 */
export function createVIPReclinerCushionGeometry(): THREE.BufferGeometry {
  const w = 0.62;
  const h = 0.19;
  const d = 0.6;
  const geo = createRoundedSubdividedBox(w, h, d, 0.078, 22, 10, 20);
  const pos = geo.attributes.position;

  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Plump pillowy leather dome on top with gentle ergonomic thigh groove
    if (ny > -0.2) {
      const topW = THREE.MathUtils.smoothstep(ny, -0.2, 0.85);
      const sideBolster = Math.pow(Math.abs(nx), 2.3) * 0.036;
      const puff = Math.cos(nx * Math.PI * 0.48) * Math.cos(nz * Math.PI * 0.48) * 0.024;
      const stitchSeam = Math.exp(-Math.pow((nz + 0.1) / 0.1, 2)) * 0.015;
      y += topW * (sideBolster + puff - stitchSeam);
    }

    // Thick rolled front footrest / waterfall knee roll (-Z)
    if (nz < -0.45) {
      const t = THREE.MathUtils.smoothstep(-nz, 0.45, 1.0);
      y -= t * t * 0.052;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Overstuffed VIP leather recliner footrest / front kick pad under the knee roll.
 */
export function createVIPFootrestGeometry(): THREE.BufferGeometry {
  const w = 0.58;
  const h = 0.25;
  const d = 0.11;
  const geo = createRoundedSubdividedBox(w, h, d, 0.045, 14, 10, 6);
  const pos = geo.attributes.position;
  const hw = w / 2;
  const hh = h / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / hw;
    const ny = y / hh;
    // Soft puffy front leather pillow
    if (z < 0) {
      z -= Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5) * 0.022;
    }
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Plush 2-tier overstuffed VIP leather recliner backrest:
 * - Thick puffy lower lumbar bolster + plump upper thoracic pillow + wrap-around wings
 * - Deep physical leather seam groove so grazing light creates rich dark/light leather contrast
 */
export function createVIPReclinerBackrestGeometry(): THREE.BufferGeometry {
  const w = 0.64;
  const h = 0.56;
  const d = 0.19;
  const geo = createRoundedSubdividedBox(w, h, d, 0.075, 24, 24, 10);
  const pos = geo.attributes.position;

  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Gentle luxury wrap-around curve
    z -= Math.pow(Math.abs(nx), 2.0) * 0.055;

    if (nz < 0.25) {
      const frontW = THREE.MathUtils.smoothstep(-nz, -0.25, 0.85);
      // Distinct deep horizontal recliner split seam across middle
      const centerSplit = Math.exp(-Math.pow((ny - 0.04) / 0.14, 2)) * 0.032;
      // Plump lower & upper leather pillow puffs
      const puff = Math.cos(nx * Math.PI * 0.45) * 0.026;
      const sideWings = THREE.MathUtils.smoothstep(Math.abs(nx), 0.55, 0.96) * 0.032;
      z -= frontW * (puff + sideWings - centerSplit);
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Thick rolled VIP leather headrest bolster pillow (distinctly visible in POV & 3/4 views!).
 */
export function createVIPHeadrestGeometry(): THREE.BufferGeometry {
  const w = 0.62;
  const h = 0.23;
  const d = 0.19;
  const geo = createRoundedSubdividedBox(w, h, d, 0.088, 22, 14, 10);
  const pos = geo.attributes.position;

  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Soft wrap & plush center crown
    z -= Math.pow(Math.abs(nx), 2.0) * 0.045;
    if (nz < 0.2) {
      const fw = THREE.MathUtils.smoothstep(-nz, -0.2, 0.85);
      z -= fw * Math.cos(nx * Math.PI * 0.45) * Math.cos(ny * Math.PI * 0.48) * 0.028;
    }
    y += Math.cos(nx * Math.PI * 0.5) * 0.012;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Wide boxy-plush VIP recliner armrest console (full height side block with rounded leather top pad).
 */
export function createVIPArmrestConsoleGeometry(): THREE.BufferGeometry {
  const w = 0.145;
  const h = 0.56;
  const d = 0.68;
  const geo = createRoundedSubdividedBox(w, h, d, 0.045, 10, 10, 14);
  const pos = geo.attributes.position;

  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);

    const nx = x / hw;
    const ny = y / hh;
    const nz = z / hd;

    // Slightly wider plush leather pad on top, sleeker tucked side near floor
    if (ny > 0.45) {
      const topT = THREE.MathUtils.smoothstep(ny, 0.45, 1.0);
      x *= 1 + topT * 0.14;
      y += Math.cos(nx * Math.PI * 0.5) * topT * 0.016;
    }
    // Slight front nose slope
    if (nz < -0.6 && ny > 0.3) {
      const ft = THREE.MathUtils.smoothstep(-nz, 0.6, 1.0);
      y -= ft * 0.015;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}
