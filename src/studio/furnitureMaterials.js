import * as THREE from 'three';
import { wharfedaleArtwork } from './wharfedaleArtwork.js';
import { leakPanelArtwork } from './leakStereo130Artwork.js';
import { rugPileTextures } from './roundRugModel.js';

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
      const [r, g, b, a = 255] = sample(x / width, y / height, x, y);
      pixels.set([r, g, b, a], (y * width + x) * 4);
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

function controlScreen() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 216;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 384, 216);
  background.addColorStop(0, '#171f26');
  background.addColorStop(.58, '#344854');
  background.addColorStop(1, '#151d25');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 384, 216);
  for (const [y, title, accent, symbol] of [[15, 'AI 맞춤건조+', '#e49c76', '☀'], [113, 'AI 맞춤세탁+', '#82afd6', '≈']]) {
    ctx.fillStyle = 'rgba(168, 197, 211, .12)';
    ctx.beginPath();
    ctx.roundRect(11, y, 362, 88, 12);
    ctx.fill();
    ctx.fillStyle = '#f1f4f3';
    ctx.font = '600 22px "Malgun Gothic", sans-serif';
    ctx.fillText(title, 25, y + 31);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(39, y + 61, 13, 0, tau);
    ctx.fill();
    ctx.fillStyle = '#f5f8fb';
    ctx.font = '18px sans-serif';
    ctx.fillText(symbol, 32, y + 67);
    ctx.font = '15px "Malgun Gothic", sans-serif';
    ctx.fillText('표준', 61, y + 66);
    ctx.fillText('▷  시작', 294, y + 60);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function ratingPlate({ sku, capacity }) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e5e4dd';
  ctx.fillRect(0, 0, 512, 224);
  ctx.fillStyle = '#282c2d';
  ctx.font = 'bold 38px Arial, sans-serif';
  ctx.fillText('SAMSUNG', 22, 55);
  ctx.font = '19px Arial, sans-serif';
  ctx.fillText('BESPOKE', 389, 53);
  ctx.fillRect(22, 71, 468, 2);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('MODEL', 22, 118);
  ctx.fillText('CAPACITY', 22, 170);
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(sku, 171, 119);
  ctx.fillText(capacity + ' L', 171, 171);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function perforation(u, v) {
  const row = Math.floor(v * 2);
  const dx = ((u + row * .25) * 2 % 1) - .5, dy = (v * 2 % 1) - .5;
  const radius = Math.hypot(dx, dy);
  const metal = THREE.MathUtils.smoothstep(radius, .27, .36);
  const lip = 23 * Math.exp(-((radius - .38) ** 2) / .003) * (dx - dy);
  return 39 + 203 * metal + lip;
}

const quartzChips = noiseTile(117, 93, 60467887);
const walnutFibres = noiseTile(153, 9, 851932), walnutPores = noiseTile(241, 78, 85165);
function walnutVeneer(u, v) {
  const drift = .012 * Math.sin(tau * v) + .019 * (slowGrain(v, u) - .5);
  const x = u + drift, dx = x - .58, dy = v - .20;
  const arch = Math.hypot(dx, .22 * dy);
  const figure = Math.exp(-19 * dx * dx - 2.5 * dy * dy);
  const ring = .5 + .5 * Math.cos(tau * (19 * arch + .8 * slowGrain(x, v)));
  const ray = walnutFibres(x + .012 * figure * ring, v);
  return 246 - 44 * ray ** 2 - 41 * figure * ring ** 5 - 24 * walnutPores(x, v) ** 3;
}

const oakFibres = noiseTile(187, 12, 41423), oakPores = noiseTile(307, 95, 5849);
function oakFoil(u, v) {
  const x = u + .018 * (slowGrain(v, u) - .5) + .009 * Math.sin(tau * (v + .6 * u));
  const radius = Math.hypot(x - .43, .23 * (v - .28));
  const ring = .5 + .5 * Math.cos(tau * (28 * radius + .28 * slowGrain(x, v)));
  const fibre = oakFibres(x + .006 * ring, v), pores = oakPores(x, v);
  return 249 - 25 * fibre ** 2 - 18 * ring ** 6 * (.3 + .7 * fibre) - 24 * pores ** 4;
}

const grilleWeave = {
  size: 128, repeat: 44, sample: (u, v) => {
    const warp = .5 + .5 * Math.cos(tau * (8 * u + 4 * v)), weft = .5 + .5 * Math.cos(tau * (8 * u - 4 * v));
    return 62 + 157 * Math.max(warp ** 4, .86 * weft ** 3) + 23 * flecks(u, v);
  },
};

const surfaceTiles = {
  oakFoil: { size: 768, sample: oakFoil },
  walnutVeneer: { size: 512, sample: walnutVeneer },
  speakerCloth: grilleWeave,
  lintonCloth: { ...grilleWeave, alpha: value => 178 + 77 * THREE.MathUtils.smoothstep(value, 82, 160) },
  speakerFelt: { size: 128, repeat: 24, sample: (u, v) => 209 + 40 * flecks(4 * u, 4 * v) },
  wovenKevlar: { size: 64, repeat: 94, sample: (u, v) => {
    const warp = .5 + .5 * Math.cos(tau * 7 * (u + v)), weft = .5 + .5 * Math.cos(tau * 7 * (u - v));
    return 135 + 103 * (Math.floor(u * 14) % 2 ? warp : weft);
  } },
  matteKevlar: { size: 128, repeat: 53, sample: (u, v) => {
    const a = 8 * (u + v), b = 8 * (u - v);
    const strand = (Math.floor(a) + Math.floor(b)) % 2 ? a : b;
    return 133 + 111 * Math.sin(Math.PI * strand) ** 2;
  } },
  tweeterMesh: { size: 64, repeat: 110, cutout: true, sample: (u, v) => {
    const row = Math.floor(v * 6);
    const dx = ((u * 6 + (row % 2) / 2) % 1) - .5, dy = (v * 6 % 1) - .5;
    return 255 * THREE.MathUtils.smoothstep(Math.hypot(dx, dy), .27, .37);
  } },
  quartz: { size: 256, repeat: 1.5, sample: (u, v) =>
    253 - 7 * flecks(u, v) - 18 * THREE.MathUtils.smoothstep(quartzChips(u, v), .58, .92) },
  bamboo: { size: 256, repeat: 1.6, sample: (u, v) => {
    const strip = Math.floor(u * 48) / 48;
    return 251 - 12 * fibres(v, u) - 9 * slowGrain(v, strip) - 5 * Math.cos(tau * 48 * u) ** 18;
  } },
  powderCoat: { size: 64, repeat: 8, sample: (u, v) => 247 + 8 * flecks(u, v) },
  brushedSteel: { size: 128, repeat: 3.5, sample: (u, v) => 236 + 16 * fibres(u, v) + 3 * Math.cos(tau * v * 33) },
  perforatedSteel: { size: 64, repeat: 68, sample: perforation },
  leakVentMesh: { size: 64, repeat: 145, sample: perforation },
};

function surfaceMap({ size, repeat, sample, cutout, alpha }) {
  const map = texture(size, size, (u, v) => {
    const value = sample(u, v);
    return cutout ? [255, 255, 255, value] : [value, value, value, alpha?.(value)];
  });
  if (repeat) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat, repeat);
  }
  map.anisotropy = 4;
  return map;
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
  const surfaceMaps = new Map();
  let display, pileMaps;
  const wool = { roughness: .94, specularIntensity: .14, sheen: .32, sheenColor: new THREE.Color('#a7a095'),
    sheenRoughness: .88, vertexColors: true };
  const finishes = {
    paint: { roughness: .55 },
    fabric: { map: weave, bumpMap: weave, bumpScale: .00065, roughness: .95 },
    rugPile: { ...wool, normalScale: new THREE.Vector2(.72, .72) },
    rugYarn: wool,
    wood: { map: grain, bumpMap: grain, bumpScale: .00035, roughness: .48 },
    oakFoil: { roughness: .53, bumpScale: .00007 },
    walnutVeneer: { roughness: .48, specularIntensity: .42, bumpScale: .00012 },
    speakerCloth: { roughness: .93, bumpScale: .00019 },
    lintonCloth: { roughness: .94, bumpScale: .00015, transparent: true, depthWrite: false },
    speakerFelt: { roughness: .96, bumpScale: .00004 },
    portLining: { roughness: 1, specularIntensity: .04 },
    wovenKevlar: { roughness: .46, metalness: .18, bumpScale: .00010 },
    matteKevlar: { roughness: .60, metalness: .04, specularIntensity: .43, bumpScale: .00013 },
    tweeterMesh: { roughness: .44, metalness: .50, alphaTest: .43 },
    wharfedaleBadge: { roughness: .38, metalness: .45 },
    dentonPlate: { roughness: .46, metalness: .28 },
    lintonPlate: { roughness: .46, metalness: .28 },
    leakFrontPanel: { roughness: .39, metalness: .34 },
    leakRearPanel: { roughness: .52, metalness: .28 },
    quartz: { roughness: .34, bumpScale: .00006 },
    bamboo: { roughness: .43, bumpScale: .00018 },
    leather: { bumpMap: weave, bumpScale: .00018, roughness: .56 },
    rubber: { roughness: .88 },
    satin: { roughness: .37, metalness: .19 },
    lacquer: { roughness: .26, metalness: .10 },
    metal: { roughness: .3, metalness: .72 },
    brushedNickel: { bumpScale: .00006, roughness: .27, metalness: .92 },
    diffuser: { roughness: .38 },
    canopy: { roughness: .56 },
    suspensionCord: { roughness: .78 },
    mirror: { map: silver, roughness: .075, metalness: .48 },
    powderCoat: { bumpScale: .00012, roughness: .51, metalness: .13 },
    dockedSatin: { roughness: .37, metalness: .19, vertexColors: true },
    brushedSteel: { bumpScale: .00010, roughness: .34, metalness: .48 },
    perforatedSteel: { bumpScale: .00055, roughness: .39, metalness: .52 },
    leakVentMesh: { bumpScale: .00013, roughness: .48, metalness: .42 },
    smokedGlass: { roughness: .09, clearcoat: 1, clearcoatRoughness: .06, transparent: true, opacity: .49, depthWrite: false },
    opticalGlass: { roughness: .12, metalness: .10, transparent: true, opacity: .16, depthWrite: false },
    satinGlass: { roughness: .36, metalness: .02, clearcoat: .48, clearcoatRoughness: .27 },
    bespokeGlass: { roughness: .29, metalness: 0, ior: 1.49, clearcoat: .72, clearcoatRoughness: .16 },
    indicator: { roughness: .4, emissive: '#d7e5e9', emissiveIntensity: .42 },
    lcd: { roughness: .32, emissive: '#ffffff', emissiveIntensity: .38 },
  };
  const materials = new Map(), emitters = new Map();
  return {
    label(column) {
      if (!materials.has(column.sku)) {
        const map = ratingPlate(column);
        if (map) surfaceMaps.set(column.sku, map);
        materials.set(column.sku, new THREE.MeshStandardMaterial({ map, name: column.sku + '_Label', roughness: .69 }));
      }
      return materials.get(column.sku);
    },
    get(color, finish = 'paint') {
      const key = `${finish}/${color}`;
      if (!materials.has(key)) {
        const settings = finishes[finish];
        const Material = settings?.clearcoat || settings?.specularIntensity !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
        const material = new Material({ name: finish, color, ...finishes[finish] });
        if (finish === 'rugPile') {
          pileMaps ??= rugPileTextures();
          Object.assign(material, pileMaps);
        }
        const tile = finish === 'brushedNickel' ? 'brushedSteel' : finish;
        if (surfaceTiles[tile]) {
          if (!surfaceMaps.has(tile)) surfaceMaps.set(tile, surfaceMap(surfaceTiles[tile]));
          material.map = surfaceMaps.get(tile);
          if (finishes[finish].bumpScale) material.bumpMap = material.map;
        }
        if (finish === 'wharfedaleBadge' || finish === 'dentonPlate' || finish === 'lintonPlate') {
          const map = wharfedaleArtwork(finish);
          if (map) {
            material.map = map;
            surfaceMaps.set(finish, map);
          }
        }
        if (finish === 'leakFrontPanel' || finish === 'leakRearPanel') {
          if (!surfaceMaps.has(finish)) surfaceMaps.set(finish, leakPanelArtwork(finish === 'leakRearPanel'));
          material.map = surfaceMaps.get(finish);
        }
        if (finish === 'lcd') {
          display ??= controlScreen();
          material.map = material.emissiveMap = display;
          if (!display) {
            material.color.set('#364651');
            material.emissive.copy(material.color);
          }
        }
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
      for (const map of [weave, grain, silver, display, ...surfaceMaps.values(), ...Object.values(pileMaps ?? {})]) map?.dispose();
    },
  };
}
