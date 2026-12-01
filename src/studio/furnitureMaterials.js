import * as THREE from 'three';

const tau = 2 * Math.PI;

function noiseTile(cols, rows, seed) {
  const values = Float32Array.from({ length: cols * rows }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
  const at = (x, y) => values[(y % rows) * cols + (x % cols)];
  return (u, v) => {
    const x = (u - Math.floor(u)) * cols, y = (v - Math.floor(v)) * rows;
    const i = Math.floor(x), j = Math.floor(y);
    const a = THREE.MathUtils.smoothstep(x - i, 0, 1), b = THREE.MathUtils.smoothstep(y - j, 0, 1);
    const first = THREE.MathUtils.lerp(at(i, j), at(i + 1, j), a);
    const next = THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a);
    return THREE.MathUtils.lerp(first, next, b);
  };
}

const slowGrain = noiseTile(4, 9, 32), fibres = noiseTile(16, 128, 91), flecks = noiseTile(32, 32, 78);

function texture(width, height, sample) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      pixels.set([...sample(x / width, y / height, x, y), 255], (y * width + x) * 4);
    }
  }
  const map = new THREE.DataTexture(new Uint8Array(pixels.buffer), width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function textile(u, v, x, y) {
  const over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2;
  const yarn = Math.cos(tau * 32 * (over ? u : v));
  const slub = 5 * Math.sin(tau * (9 * u + 3 * v)) + 3 * Math.cos(tau * (13 * v - u));
  const value = 228 + 15 * yarn + slub + 13 * (flecks(u, v) - .5);
  return [value, value, value];
}

function ash(u, v) {
  const flow = slowGrain(u, v);
  const bend = .43 * Math.sin(tau * u) + 1.15 * flow;
  const along = .5 + .5 * Math.cos(tau * (13 * v + bend));
  const dx = u - .5, dy = v - .5;
  const arc = .5 + .5 * Math.cos(tau * (19 * Math.hypot(.58 * dx, 1.7 * dy) + .32 * flow));
  const feather = Math.exp(-13 * dx * dx - 37 * dy * dy);
  const rings = THREE.MathUtils.lerp(along ** 6, arc ** 7, feather);
  const grain = 13 * rings + 18 * fibres(u, v + bend * .018) ** 2 + 9 * flow;
  return [254 - grain, 252 - grain * 1.13, 249 - grain * 1.3];
}

export function makeFurnitureMaterials() {
  const weave = texture(128, 128, textile);
  const grain = texture(256, 256, ash);
  for (const map of [weave, grain]) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
  }
  // 좁은 프레임과 쿠션 옆면에서도 같은 밀도의 직조와 나뭇결이 보이도록 UV 단위는 m로 맞춘다.
  weave.repeat.set(9, 9);
  grain.repeat.set(.86, 2.3);
  const silver = texture(128, 256, (u, v) => {
    const daylight = THREE.MathUtils.smoothstep(v - .21 * u, .16, .66);
    const value = 142 + 98 * daylight;
    return [value - 6, value + 1, value + 3];
  });
  const finishes = {
    paint: { roughness: .55 },
    fabric: { map: weave, bumpMap: weave, bumpScale: .00065, roughness: .95 },
    wood: { map: grain, bumpMap: grain, bumpScale: .00035, roughness: .48 },
    rubber: { roughness: .88 },
    satin: { roughness: .37, metalness: .19 },
    lacquer: { roughness: .26, metalness: .10 },
    metal: { roughness: .3, metalness: .72 },
    diffuser: { roughness: .38 },
    canopy: { roughness: .56 },
    suspensionCord: { roughness: .78 },
    mirror: { map: silver, roughness: .075, metalness: .48 },
  };
  const materials = new Map(), emitters = new Map();
  return {
    get(color, finish = 'paint') {
      const key = `${finish}/${color}`;
      if (!materials.has(key)) {
        const material = new THREE.MeshStandardMaterial({ name: finish, color, ...finishes[finish] });
        materials.set(key, material);
        if (finish === 'diffuser') {
          const unlit = material.clone();
          material.emissive.set(color);
          material.emissiveIntensity = 1.2;
          const pair = { on: material, off: unlit };
          emitters.set(material, pair);
          emitters.set(unlit, pair);
          materials.set(key + '/off', unlit);
        }
      }
      return materials.get(key);
    },
    powered(material, on) {
      const pair = emitters.get(material);
      return pair ? (on ? pair.on : pair.off) : material;
    },
    dispose() {
      for (const material of materials.values()) material.dispose();
      for (const map of [weave, grain, silver]) map.dispose();
    },
  };
}
