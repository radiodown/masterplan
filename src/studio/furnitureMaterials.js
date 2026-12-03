import * as THREE from 'three';
import { wharfedaleArtwork } from './wharfedaleArtwork.js';
import { leakPanelArtwork } from './leakStereo130Artwork.js';
import { rugPileTextures } from './roundRugModel.js';
import { bookJacketAtlas } from './bookJackets.js';

const tau = 2 * Math.PI;
const leafAtlases = {
  leafColor: new URL('../assets/plants/leaf-color.webp', import.meta.url).href,
  leafSurface: new URL('../assets/plants/leaf-surface.webp', import.meta.url).href,
};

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

function cutPaper(_u, v, x) {
  if (v > .90) {
    const thread = .5 + .5 * Math.cos(tau * x / 13);
    return [152 + 75 * thread, 111 + 96 * thread, 82 + 84 * thread];
  }
  const cut = x + .61 * Math.sin(tau * v + .013 * x) + .30 * Math.sin(2 * tau * v + .041 * x);
  const sheets = .5 + .5 * Math.cos(tau * cut / 3.4);
  const signatures = (.5 + .5 * Math.cos(tau * (cut / 23.6 + .18 * Math.sin(cut / 53)))) ** 14;
  const value = 252 - 15 * sheets ** 3 - 21 * signatures - 5 * flecks(x / 768, v);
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
  terracotta: { size: 192, repeat: 13, sample: (u, v) =>
    237 + 11 * flecks(u, v) + 6 * slowGrain(u, v) - 14 * flecks(v, u) ** 9 },
  stoneware: { size: 128, repeat: 16, sample: (u, v) =>
    246 + 6 * flecks(u, v) - 18 * flecks(v, u) ** 16 },
  bark: { size: 128, repeat: 12, sample: (u, v) =>
    192 + 38 * fibres(v, u + .024 * slowGrain(u, v)) + 20 * flecks(u, v) },
  pottingMix: { size: 192, repeat: 13, sample: (u, v) =>
    110 + 89 * flecks(u, v) + 51 * fibres(v, u) + 22 * slowGrain(u, v) },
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

function boucleStitches() {
  const cells = 24, loops = [];
  let seed = 137;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < cells * cells; i++) {
    const a = random() * tau;
    loops.push({ x: .18 + .64 * random(), y: .18 + .64 * random(), c: Math.cos(a), s: Math.sin(a),
      w: .36 + .29 * random(), h: .21 + .16 * random(), rise: .63 + .37 * random() });
  }
  return (u, v) => {
    const px = u * cells, py = v * cells, col = Math.floor(px), row = Math.floor(py);
    let height = .13;
    for (let y = row - 1; y <= row + 1; y++) for (let x = col - 1; x <= col + 1; x++) {
      const loop = loops[((y + cells) % cells) * cells + (x + cells) % cells];
      const dx = px - x - loop.x, dy = py - y - loop.y;
      const a = (dx * loop.c + dy * loop.s) / loop.w, b = (dy * loop.c - dx * loop.s) / loop.h;
      const edge = Math.sqrt(a * a + b * b) - 1;
      height = Math.max(height, loop.rise * Math.exp(-3.8 * edge * edge) * (.87 + .13 * b));
    }
    return height;
  };
}

const upholsteredTextiles = {
  kilanda: { relief: .00042, height(u, v) {
    const warp = 64 * u + .20 * (slowGrain(v, u) - .5), weft = 60 * v + .17 * (slowGrain(u, v) - .5);
    const over = (Math.floor(warp) + Math.floor(weft)) % 2 === 0;
    const yarn = .5 - .5 * Math.cos(tau * (over ? warp : weft));
    return .08 + .70 * Math.sqrt(yarn) + .20 * (over ? fibres(v, u) : fibres(u, v));
  } },
  samsala: { relief: .0022, height(u, v) {
    const wave = 10 * u + .035 * Math.sin(tau * (v + u)) + .035 * (slowGrain(u, v) - .5);
    return (.5 + .5 * Math.cos(tau * wave)) ** .44;
  } },
  axvall: { relief: .0011, height: boucleStitches() },
  johanneshov: { relief: .0006, height(u, v) {
    const x = 40 * u + .18 * (slowGrain(u, v) - .5), y = 40 * v + .16 * (slowGrain(v, u) - .5);
    const warp = (Math.floor(x) - Math.floor(y) + 44) % 4 < 2;
    const thread = .5 + .5 * Math.cos(tau * (warp ? x : y));
    return .15 + .73 * thread + .12 * fibres(u, v);
  } },
};

function upholsteryMaps({ height, relief }) {
  const size = 384, span = .104, heights = new Float32Array(size * size);
  let seed = 217;
  const map = texture(size, size, (u, v, x, y) => {
    const grain = .6 * flecks(u, v) + .4 * fibres(v, u), rise = height(u, v);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const nap = seed / 4294967296 - .5;
    heights[y * size + x] = relief * (rise + .12 * (grain - .5) + .065 * nap);
    const light = 184 + 54 * rise + 21 * (grain - .5) + 45 * nap;
    return [light, light, light];
  });
  const at = (x, y) => heights[((y + size) % size) * size + (x + size) % size];
  const normalMap = texture(size, size, (_u, _v, x, y) => {
    const dx = (at(x - 1, y) - at(x + 1, y)) * size / (2 * span);
    const dy = (at(x, y - 1) - at(x, y + 1)) * size / (2 * span);
    const scale = 127.5 / Math.hypot(dx, dy, 1);
    return [127.5 + dx * scale, 127.5 + dy * scale, 127.5 + scale];
  });
  normalMap.colorSpace = THREE.NoColorSpace;
  for (const tile of [map, normalMap]) {
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
    tile.repeat.set(1 / span, 1 / span);
    tile.anisotropy = 8;
  }
  return { map, normalMap };
}

export function makeFurnitureMaterials(onTextureLoad) {
  let disposed = false;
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
    monetPrint: { roughness: .93 },
    fabric: { map: weave, bumpMap: weave, bumpScale: .00065, roughness: .95 },
    kilanda: { roughness: .92, specularIntensity: .16, sheen: .24, sheenRoughness: .88 },
    samsala: { roughness: .89, specularIntensity: .19, sheen: .35, sheenRoughness: .79 },
    axvall: { roughness: .96, specularIntensity: .13, sheen: .18, sheenRoughness: .93 },
    johanneshov: { roughness: .82, specularIntensity: .22, sheen: .42, sheenRoughness: .77 },
    upholsteryThread: { roughness: .93 },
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
    foliage: { roughness: .62, bumpScale: .00026, vertexColors: true },
    waxyFoliage: { roughness: .35, clearcoat: .14, clearcoatRoughness: .34, bumpScale: .00068, vertexColors: true },
    terracotta: { roughness: .90, bumpScale: .00017 },
    stoneware: { roughness: .46, bumpScale: .000065 },
    bark: { roughness: .88, bumpScale: .00028 },
    pottingMix: { roughness: .98, bumpScale: .00085 },
    bookCloth: { roughness: .86, bumpScale: .000052 },
    printedJacket: { roughness: .52 },
    bookPaper: { roughness: .96, bumpScale: .000095, vertexColors: true },
    satin: { roughness: .37, metalness: .19 },
    lacquer: { roughness: .26, metalness: .10 },
    metal: { roughness: .3, metalness: .72 },
    brushedNickel: { bumpScale: .00006, roughness: .27, metalness: .92 },
    polishedAluminium: { roughness: .20, metalness: .96 },
    diffuser: { roughness: .38 },
    opalDiffuser: { color: '#f0eff2', roughness: .24 },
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
    tableGlass: { roughness: .035, ior: 1.51, transmission: 1, thickness: .0078,
      attenuationColor: new THREE.Color('#dbece2'), attenuationDistance: .18 },
    bespokeGlass: { roughness: .29, metalness: 0, ior: 1.49, clearcoat: .72, clearcoatRoughness: .16 },
    indicator: { roughness: .4, emissive: '#d7e5e9', emissiveIntensity: .42 },
    lcd: { roughness: .32, emissive: '#ffffff', emissiveIntensity: .38 },
  };
  const materials = new Map(), emitters = new Map();
  function applyLeafAtlases(material) {
    const pigment = surfaceMaps.get('leafColor'), relief = surfaceMaps.get('leafSurface');
    if (pigment?.image) {
      material.color.set(0xffffff);
      material.map = pigment;
    }
    if (relief?.image) {
      material.roughness = 1;
      material.bumpMap = material.roughnessMap = relief;
    }
    if (material.map || material.bumpMap) material.needsUpdate = true;
  }

  function loadLeafAtlases(material) {
    if (!surfaceMaps.has('leafColor')) {
      const loader = new THREE.TextureLoader(new THREE.LoadingManager(() => {
        if (disposed) return;
        for (const entry of materials.values()) {
          if (entry.name === 'foliage' || entry.name === 'waxyFoliage') applyLeafAtlases(entry);
        }
        onTextureLoad?.();
      }));
      for (const [name, url] of Object.entries(leafAtlases)) {
        const map = loader.load(url);
        map.name = name;
        map.colorSpace = name === 'leafColor' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        map.anisotropy = 4;
        surfaceMaps.set(name, map);
      }
    }
    applyLeafAtlases(material);
  }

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
        const Material = settings?.clearcoat || settings?.transmission || settings?.specularIntensity !== undefined
          ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
        const material = new Material({ name: finish, color, ...finishes[finish] });
        if (finish === 'bookCloth' || finish === 'printedJacket') {
          if (!surfaceMaps.has('bookJackets')) surfaceMaps.set('bookJackets', bookJacketAtlas());
          material.map = surfaceMaps.get('bookJackets');
          if (finish === 'bookCloth') {
            if (!surfaceMaps.has('bookWeave')) {
              const cloth = weave.clone();
              cloth.colorSpace = THREE.NoColorSpace;
              cloth.repeat.set(128, 42);
              surfaceMaps.set('bookWeave', cloth);
            }
            material.bumpMap = surfaceMaps.get('bookWeave');
          }
        }
        if (finish === 'bookPaper') {
          if (!surfaceMaps.has(finish)) {
            const edges = texture(768, 80, cutPaper);
            edges.name = 'Paper_edges'; edges.anisotropy = 8;
            surfaceMaps.set(finish, edges);
          }
          material.map = material.bumpMap = surfaceMaps.get(finish);
        }
        if ((finish === 'foliage' || finish === 'waxyFoliage') && typeof document !== 'undefined') {
          loadLeafAtlases(material);
        }
        if (finish === 'monetPrint' && typeof document !== 'undefined') {
          const map = new THREE.TextureLoader().load('/artwork/monet-w1276.jpg', () => {
            if (!disposed) onTextureLoad?.();
          });
          map.name = 'Getty_95.PA.63_W1276';
          map.userData.mimeType = 'image/jpeg';
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          material.map = map;
          surfaceMaps.set(finish, map);
        }
        if (upholsteredTextiles[finish]) {
          if (!surfaceMaps.has(finish)) {
            const maps = upholsteryMaps(upholsteredTextiles[finish]);
            surfaceMaps.set(finish, maps.map);
            surfaceMaps.set(finish + '-normal', maps.normalMap);
          }
          material.map = surfaceMaps.get(finish);
          material.normalMap = surfaceMaps.get(finish + '-normal');
          material.sheenColor.copy(material.color).lerp(new THREE.Color('#efede8'), .24);
        }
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
        if (finish === 'diffuser' || finish === 'opalDiffuser') {
          const unlit = material.clone();
          material.emissive.set(color);
          material.emissiveIntensity = 1.2;
          if (finish === 'opalDiffuser') {
            // The lit shell grades from amber at the rim to ivory at the crown.
            if (!surfaceMaps.has(finish)) surfaceMaps.set(finish, texture(1, 32, (_u, v) => {
              const t = THREE.MathUtils.smoothstep(v, 0, .96);
              return [214 + 41 * t, 196 + 59 * t, 148 + 107 * t];
            }));
            material.emissiveMap = surfaceMaps.get(finish);
            material.emissiveIntensity = .65;
          }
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
      disposed = true;
      for (const material of materials.values()) material.dispose();
      for (const map of [weave, grain, silver, display, ...surfaceMaps.values(), ...Object.values(pileMaps ?? {})]) map?.dispose();
    },
  };
}
