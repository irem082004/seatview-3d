import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ParsedGLBPart {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  isTintable: boolean;
}

export interface ParsedGLBSeat {
  name: string;
  parts: ParsedGLBPart[];
  triangleCount: number;
}

const FRAME_NAME_HINTS = [
  'metal',
  'steel',
  'chrome',
  'leg',
  'base',
  'foot',
  'pedestal',
  'frame',
  'cup',
  'holder',
  'bolt',
  'screw',
  'plastic',
  'hinge',
  'rail',
];

function shouldTintPart(meshName: string, matName: string, mat: THREE.Material): boolean {
  const combined = `${meshName} ${matName}`.toLowerCase();
  if (FRAME_NAME_HINTS.some((kw) => combined.includes(kw))) {
    return false;
  }
  if (mat instanceof THREE.MeshStandardMaterial && mat.metalness > 0.55) {
    return false;
  }
  return true;
}

function normalizeAndExtractParts(
  root: THREE.Object3D,
  name: string
): ParsedGLBSeat {
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Target realistic cinema seat envelope (fits 0.72m pitch without colliding)
  const targetWidth = 0.64;
  const targetHeight = 1.04;
  const maxHoriz = Math.max(size.x, size.z, 0.001);
  const safeHeight = Math.max(size.y, 0.001);

  const scale = Math.min(targetWidth / maxHoriz, targetHeight / safeHeight);

  // Build normalization matrix: center X/Z, sit min.y on y = 0, then scale
  const normMatrix = new THREE.Matrix4()
    .makeScale(scale, scale, scale)
    .multiply(
      new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z)
    );

  const parts: ParsedGLBPart[] = [];
  let triangleCount = 0;

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;

    const clonedGeo = obj.geometry.clone();
    const bakedMatrix = new THREE.Matrix4().multiplyMatrices(
      normMatrix,
      obj.matrixWorld
    );
    clonedGeo.applyMatrix4(bakedMatrix);
    clonedGeo.computeBoundingSphere();

    if (clonedGeo.index) {
      triangleCount += clonedGeo.index.count / 3;
    } else if (clonedGeo.attributes.position) {
      triangleCount += clonedGeo.attributes.position.count / 3;
    }

    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const isTintable = srcMat
      ? shouldTintPart(obj.name, srcMat.name, srcMat)
      : true;

    // Clone material cleanly; for tintable parts set base color white so InstancedMesh instanceColor blends cleanly
    let clonedMat: THREE.MeshStandardMaterial;
    if (srcMat instanceof THREE.MeshStandardMaterial) {
      clonedMat = srcMat.clone();
    } else {
      clonedMat = new THREE.MeshStandardMaterial({
        color: '#888888',
        roughness: 0.8,
        metalness: 0.08,
      });
    }

    if (isTintable) {
      clonedMat.color.set('#FFFFFF');
    }

    parts.push({
      geometry: clonedGeo,
      material: clonedMat,
      isTintable,
    });
  });

  // Fallback: if heuristic marked every single part as non-tintable, allow tinting all parts
  if (parts.length > 0 && parts.every((p) => !p.isTintable)) {
    parts.forEach((p) => {
      p.isTintable = true;
      p.material.color.set('#FFFFFF');
    });
  }

  return {
    name,
    parts,
    triangleCount: Math.round(triangleCount),
  };
}

export async function loadGLBSeatFromUrl(
  url: string,
  displayName: string
): Promise<ParsedGLBSeat> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return normalizeAndExtractParts(gltf.scene, displayName);
}

export async function loadGLBSeatFromFile(file: File): Promise<ParsedGLBSeat> {
  const buffer = await file.arrayBuffer();
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.parse(
      buffer,
      '',
      (gltf) => {
        try {
          resolve(normalizeAndExtractParts(gltf.scene, file.name));
        } catch (err) {
          reject(err);
        }
      },
      (err) => reject(err)
    );
  });
}

export function disposeParsedGLBSeat(seat: ParsedGLBSeat | null) {
  if (!seat) return;
  seat.parts.forEach((p) => {
    p.geometry.dispose();
    p.material.dispose();
  });
}
