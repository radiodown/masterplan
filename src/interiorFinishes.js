import * as THREE from 'three';
import { interiorWalls, perimeterWalls, kitchenWorktop, powderVanity, refrigeratorCabinet, outline } from './floorPlan84b.js';
import { finishes84b, finishSampleUrl } from './finishSchedule84b.js';

const floorBounds = new THREE.Box2().setFromPoints(outline.map(([x, z]) => new THREE.Vector2(x, z))).expandByScalar(.4);
const extent = floorBounds.getSize(new THREE.Vector2());

// A second, plan-aligned UV set keeps the soft contact shadows independent of tile size and grain direction.
export function floorOcclusionUVs(geometry) {
  const position = geometry.getAttribute('position');
  const uv = [];
  for (let i = 0; i < position.count; i++) {
    uv.push((position.getX(i) - floorBounds.min.x) / extent.x, 1 - (position.getZ(i) - floorBounds.min.y) / extent.y);
  }
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(uv, 2));
}

function floorOcclusion() {
  const scale = 56;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(extent.x * scale);
  canvas.height = Math.ceil(extent.y * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const footprints = [...interiorWalls, ...perimeterWalls, ...kitchenWorktop.sections, powderVanity.plinth,
    ...refrigeratorCabinet.endPanels, refrigeratorCabinet.storage, refrigeratorCabinet.backPanel];
  ctx.beginPath();
  for (const [x1, z1, x2, z2] of footprints) {
    ctx.rect((x1 - floorBounds.min.x) * scale, (z1 - floorBounds.min.y) * scale, (x2 - x1) * scale, (z2 - z1) * scale);
  }
  for (const [blur, opacity] of [[9, .53], [2, .58]]) {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = `rgba(0,0,0,${opacity})`;
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.channel = 1;
  return map;
}

export function makeInteriorFinishes(anisotropy, onReady) {
  let disposed = false;
  const manager = new THREE.LoadingManager(() => { if (!disposed) onReady(); });
  const loader = new THREE.TextureLoader(manager);
  const occlusion = floorOcclusion();
  const textures = [occlusion];
  const materials = {};
  for (const [key, spec] of Object.entries(finishes84b)) {
    const surface = new THREE.MeshStandardMaterial({ name: spec.label, color: spec.color, roughness: spec.roughness });
    materials[key] = surface;
    if (!spec.sample) continue;

    function load(sample, colorSpace, apply) {
      const texture = loader.load(finishSampleUrl(sample), loaded => {
        if (disposed) return;
        apply(loaded);
        surface.needsUpdate = true;
      });
      texture.colorSpace = colorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1 / spec.span[0], 1 / spec.span[1]);
      texture.anisotropy = anisotropy;
      textures.push(texture);
    }
    load(spec.sample, THREE.SRGBColorSpace, texture => {
      surface.map = texture;
      surface.color.set(0xffffff);
      if (!spec.relief) surface.bumpMap = texture;
    });
    surface.bumpScale = spec.relief ?? .00085;
    if (spec.relief) load(spec.sample + '-height', THREE.NoColorSpace, texture => { surface.bumpMap = texture; });
  }
  for (const key of ['plank', 'entry', 'bathFloor', 'balconyFloor']) materials[key].aoMap = occlusion;
  return {
    materials, loader,
    dispose() {
      disposed = true;
      for (const material of Object.values(materials)) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
