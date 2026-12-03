import * as THREE from 'three';
import { turnedProfile } from './furnitureGeometry.js';

const tau = 2 * Math.PI;
function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Rasterise overlapping, curved yarns into a seamless colour and relief tile. Each tile covers 14 cm.
export function rugPileTextures() {
  const size = 256, mask = size - 1, random = seededRandom(31071);
  const heights = new Float32Array(size * size).fill(.25);
  const shades = new Float32Array(size * size).fill(.73);
  const at = (x, y) => (x & mask) + (y & mask) * size;
  let tuftX = 0, tuftY = 0, napAngle = 0;
  for (let yarn = 0; yarn < 3600; yarn++) {
    if (yarn % 4 === 0) {
      tuftX = random() * size; tuftY = random() * size;
      napAngle = 1.1 * Math.sin(tau * tuftX / size + Math.sin(tau * tuftY / size))
        + .7 * Math.cos(tau * tuftY / size) + (random() - .5) * 2;
    }
    const x = tuftX + (random() - .5) * 6, y = tuftY + (random() - .5) * 6;
    const angle = napAngle + (random() - .5) * .85, dx = Math.cos(angle), dy = Math.sin(angle);
    const length = 9 + 22 * random(), bend = (random() - .5) * 9, width = .72 + random() * 1.05;
    const tone = .64 + random() * .31, steps = Math.ceil(length * 1.2);
    for (let step = 0; step <= steps; step++) {
      const t = step / steps, arc = bend * Math.sin(Math.PI * t);
      const cx = x + dx * t * length - dy * arc, cy = y + dy * t * length + dx * arc;
      const r = width * (.48 + .52 * Math.sin(Math.PI * (.08 + .84 * t)));
      for (let iy = Math.floor(cy - r); iy <= cy + r; iy++) {
        for (let ix = Math.floor(cx - r); ix <= cx + r; ix++) {
          const distance = ((ix - cx) ** 2 + (iy - cy) ** 2) / (r * r);
          if (distance >= 1) continue;
          const weight = .72 * (1 - distance), i = at(ix, iy);
          heights[i] += weight * (.43 + .20 * t + .32 * (1 - distance) - heights[i]);
          shades[i] += weight * (tone + .10 * t + .055 * (1 - distance) - shades[i]);
        }
      }
    }
  }
  const rgb = new Uint8Array(size * size * 4), normals = new Uint8Array(rgb.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = at(x, y), shade = Math.min(255, Math.round(253 * shades[i] + 3 * random()));
      rgb.set([shade, shade, shade, 255], i * 4);
      const nx = (heights[at(x - 1, y)] - heights[at(x + 1, y)]) * 1.45;
      const ny = (heights[at(x, y - 1)] - heights[at(x, y + 1)]) * 1.45;
      const scale = 127.5 / Math.hypot(nx, ny, 1);
      normals.set([128 + nx * scale, 128 + ny * scale, 127.5 + scale, 255], i * 4);
    }
  }
  function tile(data, colorSpace) {
    const map = new THREE.DataTexture(data, size, size);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1 / .14, 1 / .14);
    map.colorSpace = colorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
  }
  return { map: tile(rgb, THREE.SRGBColorSpace), normalMap: tile(normals, THREE.NoColorSpace) };
}

function nap(x, z) {
  return .58 * Math.sin(12 * x + 3 * Math.sin(5 * z)) + .42 * Math.cos(16 * z - 4 * x + Math.sin(8 * x));
}

function pileHeight(r, x, z, h) {
  return h * (.81 + .058 * nap(x, z) - .20 * THREE.MathUtils.smoothstep(r, .94, 1));
}

function pileBody(radius, h) {
  const profile = [[0, .12 * h], [.961 * radius, .12 * h], [.975 * radius, .20 * h],
    [.986 * radius, .40 * h], [.986 * radius, .58 * h]];
  for (let i = 30; i >= 0; i--) profile.push([radius * .983 * i / 30, h]);
  const geometry = turnedProfile(profile, 144), positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i), top = positions.getY(i) > .9 * h;
    if (top) positions.setY(i, pileHeight(Math.hypot(x, z) / radius, x, z, h));
    const value = (top ? .96 : .84) + .037 * nap(x, z);
    colors.fill(value, i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Short bent tufts break the surface and silhouette. The buried roots join the continuous pile underneath.
function yarnTips(radius, h) {
  const positions = [], colors = [], indices = [], random = seededRandom(9683);
  const faceTufts = 4400, edgeTufts = 6400;
  for (let i = 0; i < faceTufts + edgeTufts; i++) {
    const edge = i >= faceTufts, a = tau * random();
    const r = edge ? .976 + .012 * random() : .985 * Math.sqrt(random());
    const x = radius * r * Math.cos(a), z = radius * r * Math.sin(a);
    const y = pileHeight(r, x, z, h) - (edge ? .0002 + .0024 * random() : .0016);
    const angle = (edge ? a : .7 + 1.2 * nap(x * .7, z * .7)) + (random() - .5) * 1.9;
    const dx = Math.cos(angle), dz = Math.sin(angle), run = edge ? .007 + .005 * random() : .004 + .006 * random();
    const rise = edge ? -h * (.12 + .29 * random()) : .0021 + .0035 * random(), bend = .0036 * (random() - .5);
    const width = .00042 + .00053 * random(), length = Math.hypot(rise, run);
    const shade = .77 + .22 * random(), start = positions.length / 3;
    for (const t of [0, .54, .87]) {
      const cross = width * (t === .54 ? 1 : .68), arc = bend * Math.sin(t * Math.PI);
      const centreY = y + rise * t + (edge ? .0034 : .0013) * Math.sin(t * Math.PI);
      for (let side = 0; side < 3; side++) {
        const u = cross * Math.cos(tau * side / 3), v = cross * Math.sin(tau * side / 3);
        positions.push(x + dx * run * t - dz * (u + arc) + dx * rise / length * v,
          centreY - run / length * v, z + dz * run * t + dx * (u + arc) + dz * rise / length * v);
        const value = shade * (t ? .98 : .75);
        colors.push(value, value, value);
      }
    }
    positions.push(x + dx * run, y + rise, z + dz * run);
    colors.push(shade, shade, shade);
    for (let side = 0; side < 3; side++) {
      const u = start + side, v = start + (side + 1) % 3;
      indices.push(u, v, v + 3, u, v + 3, u + 3, u + 3, v + 3, v + 6, u + 3, v + 6, u + 6, u + 6, v + 6, start + 9);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function roundRug(part, { w, h, get, product }) {
  const radius = w / 2;
  part.put(get('#b7aa99', 'fabric'), turnedProfile([[0, 0], [.968 * radius, 0],
    [.974 * radius, .08 * h], [.97 * radius, .19 * h], [0, .19 * h]], 144), 0, 0, 0);
  part.put(get(product.color, 'rugPile'), pileBody(radius, h), 0, 0, 0);
  part.addMesh(new THREE.Mesh(yarnTips(radius, h), get(product.color, 'rugYarn')));
}
