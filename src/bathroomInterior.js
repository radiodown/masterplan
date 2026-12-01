import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { doors, interiorCeilingHeight, structure } from './floorPlan84b.js';
import { addShowerEnclosure } from './showerEnclosure.js';

// 텍스처 한 장이 가로·세로 1.2 m입니다. 바닥은 300각, 벽은 600 × 300 모듈입니다.
const tileSpan = 1.2;

function stoneTiles(columns, base, grout) {
  const size = 512, rows = 4;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  let seed = 217;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  }
  const field = Float32Array.from({ length: 16 * 16 }, random);
  const slabs = Float32Array.from({ length: columns * rows }, random);
  const tileWidth = size / columns, tileHeight = size / rows;
  for (let y = 0; y < size; y++) {
    const iy = Math.floor(y / 32), fy = (y % 32) / 32;
    const tileRow = Math.floor(y / tileHeight) * columns;
    for (let x = 0; x < size; x++) {
      const ix = Math.floor(x / 32), fx = (x % 32) / 32;
      const next = (ix + 1) % 16, row = iy * 16, nextRow = ((iy + 1) % 16) * 16;
      const cloud = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(field[row + ix], field[row + next], fx),
        THREE.MathUtils.lerp(field[nextRow + ix], field[nextRow + next], fx), fy);
      const grain = cloud * 7 + random() * 6 + slabs[tileRow + Math.floor(x / tileWidth)] * 5;
      const joint = x % tileWidth === 0 || y % tileHeight === 0;
      const offset = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) pixels.data[offset + c] = joint ? grout[c] : base[c] + grain;
      pixels.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// 금속 수전에는 타일 벽과 긴 조명에서 오는 하이라이트를 줍니다.
function metalEnvironment() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, color] of [[0, '#f9f9f8'], [.32, '#d6d6d4'], [.50, '#8b8d8e'], [.57, '#474749'], [1, '#aeaaa5']]) {
    gradient.addColorStop(stop, color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(42, 31, 193, 11);
  ctx.fillRect(308, 91, 109, 9);
  ctx.fillStyle = '#383a3b';
  ctx.fillRect(88, 91, 62, 84);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}

function contactTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(.46, '#ccc');
  fade.addColorStop(.8, '#494949');
  fade.addColorStop(1, '#000');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(canvas);
}

function showerSprayPlate(radius) {
  const face = new THREE.Shape();
  face.absarc(0, 0, radius, 0, 2 * Math.PI, false);
  for (const [r, count] of [[0, 1], [.012, 6], [.024, 12], [.035, 18]]) {
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count;
      const jet = new THREE.Path();
      jet.absarc(r * Math.cos(angle), r * Math.sin(angle), .0016, 0, Math.PI * 2, true);
      face.holes.push(jet);
    }
  }
  return new THREE.ShapeGeometry(face, 16);
}

export function makeBathroomFinishes() {
  const wallMap = stoneTiles(2, [207, 194, 177], [229, 219, 204]);
  const floorMap = stoneTiles(4, [173, 159, 145], [218, 206, 191]);
  floorMap.repeat.set(.3 / tileSpan, .3 / tileSpan);
  const environment = metalEnvironment();
  const standard = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const wall = standard(0xffffff, .72, { map: wallMap });
  const floor = standard(0xffffff, .84, { map: floorMap });
  const glaze = new THREE.MeshPhysicalMaterial({ color: 0xf1efed, vertexColors: true, roughness: .26, clearcoat: .24,
    clearcoatRoughness: .18, envMap: environment, envMapIntensity: .22 });
  const stone = standard(0xd3c8b9, .57);
  const chrome = standard(0xf5f5f5, .16, { metalness: .94, envMap: environment, envMapIntensity: 1.05 });
  const satin = standard(0xacaaa5, .35, { metalness: .7, envMap: environment });
  const shadow = standard(0x504b46, .65);
  const contactMap = contactTexture();
  const contact = new THREE.MeshBasicMaterial({ color: 0x4b4138, alphaMap: contactMap, transparent: true, opacity: .34, depthWrite: false });
  const glass = standard(0xcecbc5, .06, { metalness: .96, envMap: environment });
  const white = standard(0xf2eee8, .54, { emissive: 0x56514c });
  const warmLED = new THREE.MeshBasicMaterial({ color: 0xffecd3, toneMapped: false });
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xfffaf1, toneMapped: false });
  const clearGlass = new THREE.MeshPhysicalMaterial({ color: 0xe6eeeb, metalness: .08, roughness: .06,
    envMap: environment, transparent: true, opacity: .085, depthWrite: false, side: THREE.DoubleSide });
  clearGlass.forceSinglePass = true;
  const glassEdge = standard(0xabc4bb, .20, { metalness: .34, envMap: environment, transparent: true, opacity: .63, depthWrite: false });
  const materials = { wall, floor, glaze, stone, chrome, satin, shadow, contact, glass, white, warmLED, diffuser, clearGlass, glassEdge };
  if (!THREE.UniformsLib.LTC_HALF_1) RectAreaLightUniformsLib.init();
  return { ...materials, dispose() {
    for (const material of Object.values(materials)) material.dispose();
    for (const texture of [wallMap, floorMap, environment, contactMap]) texture.dispose();
  } };
}

export function addBathroomInterior(room, roomId, plan, finishes, { mesh, block, rod, ceramic, floorDrain }) {
  const width = Math.abs(plan.oppositeX - plan.plumbingX);
  const length = plan.entryZ - plan.backZ;
  const wetDepth = plan.stepZ - plan.backZ;
  const inset = Math.abs(plan.wetWallX - plan.plumbingX);
  const hasShowerEnclosure = plan.fixture === 'shower';
  const door = doors.find(item => item.bathroom === roomId);
  const openingStart = door.rect[1] - plan.backZ;
  const { wall, glaze, stone, chrome, satin, shadow, contact, glass, white, warmLED, diffuser } = finishes;
  const upperWalls = new THREE.Group(), upperFixtureWall = new THREE.Group(), ceilingFittings = new THREE.Group();
  room.add(upperWalls, upperFixtureWall, ceilingFittings);

  // 광원의 긴 축은 거울장·등기구와 나란합니다. 폭 전체에서 벽과 선반을 비춥니다.
  function linearLight(color, intensity, span, depth, x, y, z, aimX) {
    const light = new THREE.RectAreaLight(color, intensity, span, depth);
    light.position.set(x, y, z);
    light.up.set(1, 0, 0);
    light.lookAt(x + aimX, y - 1, z);
    // 반대 손 평면에서도 면광원의 발광 면이 아래를 향하게 합니다.
    light.scale.x = room.scale.x;
    return light;
  }

  function rounded(rect, bottom, top, radius, finish) {
    const [x1, z1, x2, z2] = rect;
    const part = mesh(new RoundedBoxGeometry(x2 - x1, top - bottom, z2 - z1, 3, radius), finish);
    part.position.set((x1 + x2) / 2, (bottom + top) / 2, (z1 + z2) / 2);
    return part;
  }

  const patchGeometry = new THREE.PlaneGeometry(1, 1);
  function shadeContact(x, y, z, w, h, onWall = false) {
    const patch = mesh(patchGeometry, contact);
    patch.position.set(x, y, z);
    patch.scale.set(w, h, 1);
    if (onWall) patch.rotation.y = Math.PI / 2;
    else patch.rotation.x = -Math.PI / 2;
    patch.raycast = () => {};
  }

  // 실내 쪽 면만 덮어서 문과 벽의 절개선이 건축 모델을 그대로 따릅니다.
  function tiledFace(ax, az, bx, bz, bottom, top, parent = room) {
    const run = Math.hypot(bx - ax, bz - az);
    const u = ax !== bx ? ax * Math.sign(bx - ax) : az * Math.sign(bz - az);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      ax, bottom, az, bx, bottom, bz, bx, top, bz, ax, top, az,
    ], 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([
      u, bottom, u + run, bottom, u + run, top, u, top,
    ].map(v => v / tileSpan), 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    const face = mesh(geometry, wall);
    face.position.set(-(bz - az) * .002 / run, 0, (bx - ax) * .002 / run);
    if (parent !== room) parent.add(face);
  }
  for (const [ax, az, bx, bz, upper] of [
    [inset, 0, width, 0, upperWalls], [width, 0, width, openingStart, upperWalls], [width, length, 0, length, upperWalls],
    [0, length, 0, wetDepth, upperFixtureWall], [0, wetDepth, inset, wetDepth, upperFixtureWall], [inset, wetDepth, inset, 0, upperFixtureWall],
  ]) {
    tiledFace(ax, az, bx, bz, .015, structure.cutHeight);
    tiledFace(ax, az, bx, bz, structure.cutHeight, interiorCeilingHeight, upper);
  }
  tiledFace(width, openingStart, width, length, 2.2, interiorCeilingHeight, upperWalls);

  const shelfTop = 1.035, mirrorBottom = 1.39, mirrorTop = interiorCeilingHeight - .045;
  const start = wetDepth + .012, end = length - .012;
  const centerZ = (start + end) / 2, mirrorX = .163;
  block([.003, wetDepth, .101, length], .016, shelfTop - .028, stone);
  tiledFace(.101, length, .101, wetDepth, .016, shelfTop - .028);
  rounded([.004, start - .005, .185, end + .005], shelfTop - .028, shelfTop, .004, stone);
  rounded([.005, start, mirrorX - .004, end], mirrorBottom, mirrorTop, .005, satin);
  block([mirrorX - .004, start + .004, mirrorX, end - .004], mirrorBottom + .004, mirrorTop - .004, glass);
  const mirror = new Reflector(new THREE.PlaneGeometry(end - start - .008, mirrorTop - mirrorBottom - .008),
    { color: 0xbababa, textureWidth: 768, textureHeight: 768, clipBias: .002, multisample: 0 });
  mirror.position.set(mirrorX + .001, (mirrorTop + mirrorBottom) / 2, centerZ);
  mirror.rotation.y = Math.PI / 2;
  room.add(mirror);
  block([mirrorX, centerZ - .0018, mirrorX + .003, centerZ + .0018], mirrorBottom + .003, mirrorTop - .003, shadow);
  block([.100, start + .014, .143, end - .014], mirrorBottom - .012, mirrorBottom, satin);
  block([.104, start + .020, .139, end - .020], mirrorBottom - .015, mirrorBottom - .012, warmLED);
  room.add(linearLight(0xffe4c8, 12, end - start - .04, .035, .121, mirrorBottom - .016, centerZ, -.30));

  function basin() {
    const z = 1.276;
    shadeContact(.1045, .61, z, .66, .68, true);
    shadeContact(.34, .017, z, .62, .70);
    // 벽걸이 세면대의 반다리와 일체형 수전 받침, 배수부까지 이어지는 볼입니다.
    ceramic(hasShowerEnclosure ? [
      [.416, [.106, 1.102, .398, 1.451], 5, .78],
      [.428, [.104, 1.094, .413, 1.459], 6, .88],
      [.606, [.103, 1.077, .437, 1.476], 8, .94],
      [.654, [.102, 1.073, .447, 1.48], 8, .93],
    ] : [
      [.354, [.106, z - .104, .244, z + .104], 5, .76],
      [.38, [.103, z - .118, .262, z + .118], 6, .87],
      [.59, [.101, z - .137, .302, z + .137], 7, .94],
      [.647, [.101, z - .154, .317, z + .154], 7, .91],
    ], glaze);
    ceramic([
      [.631, [.106, 1.087, .419, 1.466], 5, .76],
      [.647, [.103, 1.076, .446, 1.477], 6, .88],
      [.766, [.101, 1.022, .536, 1.531], 11, .96],
      [.813, [.101, 1.016, .54, 1.537], 13, .99],
      [.826, [.102, 1.018, .538, 1.535], 13, 1],
      [.826, [.197, 1.043, .514, 1.51], 7, 1],
      [.814, [.204, 1.049, .507, 1.504], 6, .98],
      [.772, [.214, 1.063, .492, 1.49], 4.5, .91],
      [.714, [.233, 1.105, .446, 1.448], 3.4, .85],
      [.692, [.245, 1.159, .371, 1.394], 2.6, .89],
      [.688, [.255, z - .046, .333, z + .046], 2.1, .94],
    ], glaze);
    rod([.293, .688, z], [.293, .694, z], .023, shadow);
    rod([.293, .694, z], [.293, .697, z], .020, chrome);
    rod([.211, .789, z], [.215, .789, z], .009, shadow);
    rounded([.122, z - .026, .176, z + .026], .826, .835, .005, chrome);
    rounded([.127, z - .021, .172, z + .021], .834, .949, .006, chrome);
    rounded([.143, z - .018, .249, z + .018], .912, .937, .005, chrome);
    rod([.231, .908, z], [.231, .912, z], .012, satin);
    rounded([.124, z - .012, .204, z + .012], .952, .961, .004, chrome);
    floorDrain(.60, 1.19, shadow, satin);
  }

  function toilet() {
    const z = 2.025;
    shadeContact(.43, .017, z, .83, .59);
    ceramic([
      [.016, [.106, 1.888, .604, 2.162], 3.2, .72], [.038, [.103, 1.885, .619, 2.165], 3.2, .83],
      [.21, [.103, 1.88, .650, 2.17], 3.3, .92], [.34, [.104, 1.839, .711, 2.211], 3.1, .96],
      [.408, [.105, 1.825, .729, 2.225], 3, .98], [.419, [.107, 1.829, .726, 2.221], 3, .9],
    ], glaze);
    if (hasShowerEnclosure) {
      // 낮은 일체형 비데의 뒤쪽 하우징, 시트 틈, 앞이 둥근 닫힌 덮개입니다.
      ceramic([
        [.408, [.106, 1.838, .351, 2.212], 6, .83], [.471, [.107, 1.839, .348, 2.211], 6, .93],
        [.510, [.110, 1.85, .307, 2.20], 7, .98], [.516, [.114, 1.855, .298, 2.195], 7, 1],
      ], glaze);
      ceramic([
        [.419, [.305, 1.845, .715, 2.205], 2.8, .60], [.428, [.303, 1.84, .725, 2.210], 2.8, .81],
        [.443, [.303, 1.837, .733, 2.213], 2.8, .96],
      ], glaze);
      ceramic([
        [.445, [.305, 1.833, .737, 2.217], 2.9, .85], [.458, [.301, 1.83, .740, 2.22], 2.9, .98],
        [.472, [.301, 1.839, .731, 2.211], 3, 1], [.478, [.310, 1.85, .711, 2.20], 3, 1],
      ], glaze);
      rod([.303, .47, z - .092], [.303, .47, z + .092], .009, satin);
      rounded([.159, z + .097, .212, z + .122], .515, .518, .003, satin);
      for (const x of [.173, .195]) rod([x, .518, z + .11], [x, .520, z + .11], .007, chrome);
      return;
    }
    ceramic([
      [.406, [.106, 1.862, .298, 2.188], 7, .86], [.622, [.107, 1.852, .284, 2.198], 8, .95],
      [.639, [.107, 1.851, .284, 2.199], 8, 1], [.648, [.11, 1.854, .28, 2.196], 8, .98],
    ], glaze);
    rod([.177, .648, z], [.177, .651, z], .018, satin);
    ceramic([
      [.42, [.264, 1.838, .725, 2.212], 3, .72], [.434, [.264, 1.832, .736, 2.218], 3, .93],
      [.45, [.269, 1.833, .735, 2.217], 3, 1], [.456, [.275, 1.839, .729, 2.211], 3, .99],
    ], glaze);
  }

  function tubAndShower() {
    const apron = [inset, 0, width, wetDepth];
    shadeContact((inset + width) / 2, .017, wetDepth, width - inset, .18);
    ceramic([
      [.016, apron, 44, .81], [.493, apron, 44, .94], [.515, apron, 44, .99],
      [.524, [inset + .004, .004, width - .004, wetDepth - .004], 42, 1],
      [.524, [inset + .061, .058, width - .067, wetDepth - .059], 14, 1],
      [.510, [inset + .068, .065, width - .077, wetDepth - .067], 13, .97],
      [.450, [inset + .081, .084, width - .106, wetDepth - .087], 11, .92],
      [.216, [inset + .119, .130, width - .286, wetDepth - .137], 8, .85],
      [.152, [inset + .137, .151, width - .354, wetDepth - .156], 7, .88],
      [.133, [inset + .16, .177, width - .397, wetDepth - .182], 6, .92],
    ], glaze);
    const z = wetDepth * .49;
    rod([.313, .133, z], [.313, .138, z], .030, satin);
    rod([.313, .138, z], [.313, .140, z], .024, chrome);
    rod([.179, .457, z], [.187, .457, z], .024, chrome);
    for (const dz of [-.075, .075]) {
      rod([inset, .72, z + dz], [inset + .013, .72, z + dz], .036, satin);
      rod([inset + .012, .72, z + dz], [inset + .079, .72, z + dz], .018, chrome);
    }
    const x = inset + .082;
    rod([x, .72, z - .116], [x, .72, z + .116], .027, chrome);
    rod([x, .72, z + .118], [x, .72, z + .151], .030, satin);
    rounded([x - .013, z - .019, x + .123, z + .019], .69, .715, .008, chrome);
    rod([x + .10, .683, z], [x + .10, .692, z], .013, satin);
    rod([x + .029, .715, z], [x + .029, .740, z], .008, chrome);
    handShower(x, .72, z - .068, z + .15, 1.985);
  }

  function handShower(x, mixerY, outletZ, railZ, headHeight) {
    const railX = inset + .059;
    for (const y of [headHeight - .805, headHeight - .045]) {
      rod([inset, y, railZ], [inset + .009, y, railZ], .027, satin);
      rod([inset + .009, y, railZ], [railX, y, railZ], .016, chrome);
    }
    rod([railX, headHeight - .85, railZ], [railX, headHeight + .005, railZ], .010, chrome);
    rod([railX, headHeight - .22, railZ], [railX, headHeight - .175, railZ], .018, satin);
    rod([railX, headHeight - .198, railZ], [railX + .047, headHeight - .198, railZ + .02], .013, chrome);
    const wand = [railX + .04, headHeight - .25, railZ + .023];
    const head = new THREE.Vector3(railX + .137, headHeight, railZ + .023);
    rod(wand, head.toArray(), .013, chrome);
    const normal = new THREE.Vector3(.86, -.51, 0).normalize();
    const face = head.clone().addScaledVector(normal, .020);
    rod(head.clone().addScaledVector(normal, -.009).toArray(), face.toArray(), .052, chrome);
    rod(face.toArray(), face.clone().addScaledVector(normal, .0015).toArray(), .046, shadow);
    const plate = mesh(showerSprayPlate(.046), satin);
    plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    plate.position.copy(face).addScaledVector(normal, .002);
    const hosePoints = [[x, mixerY - .025, outletZ], [x + .021, mixerY - .135, outletZ + .004], [x + .058, mixerY - .279, outletZ - .028],
      [x + .072, mixerY - .30, outletZ - .099], [x + .074, mixerY - .18, outletZ - .129], [x + .054, mixerY + .26, outletZ - .037],
      [railX + .058, headHeight - .555, railZ - .065], wand];
    const path = new THREE.CatmullRomCurve3(hosePoints.map(p => new THREE.Vector3(...p)));
    const rings = Math.ceil(path.getLength() / .009) * 3;
    const hose = new THREE.TubeGeometry(path, rings, .008, 8, false);
    const vertices = hose.getAttribute('position'), normals = hose.getAttribute('normal');
    const point = new THREE.Vector3(), hoseNormal = new THREE.Vector3();
    for (let ring = 1; ring < rings; ring += 3) {
      for (let side = 0; side <= 8; side++) {
        const i = ring * 9 + side;
        point.fromBufferAttribute(vertices, i).addScaledVector(hoseNormal.fromBufferAttribute(normals, i), -.0011);
        vertices.setXYZ(i, point.x, point.y, point.z);
      }
    }
    hose.computeVertexNormals();
    mesh(hose, satin);
    rod([x, mixerY - .053, outletZ], [x, mixerY - .019, outletZ], .012, chrome);
    rod([wand[0], wand[1] - .035, wand[2]], wand, .011, chrome);
  }

  basin();
  toilet();
  let screenReflection;
  if (hasShowerEnclosure) {
    screenReflection = addShowerEnclosure(room, plan, finishes, { mesh, block, rounded, rod, floorDrain, handShower });
  } else {
    tubAndShower();
  }
  const lampX = width * .58, lampZ = length * .61, top = interiorCeilingHeight;
  ceilingFittings.add(rounded([lampX - .063, lampZ - .517, lampX + .063, lampZ + .517], top - .013, top - .002, .004, satin));
  ceilingFittings.add(rounded([lampX - .056, lampZ - .507, lampX + .056, lampZ + .507], top - .015, top - .012, .001, diffuser));
  ceilingFittings.add(linearLight(0xfff8ee, 4.3, 1.014, .112, lampX, top - .016, lampZ, 0));
  const vent = mesh(new THREE.CylinderGeometry(.091, .091, .006, 48), satin);
  vent.position.set(width * .63, top - .007, wetDepth * .42);
  const cap = mesh(new THREE.CylinderGeometry(.087, .084, .009, 48), white);
  cap.position.copy(vent.position);
  cap.position.y -= .006;
  ceilingFittings.add(vent, cap);

  function setReflections(active) {
    mirror.visible = active;
    if (screenReflection) screenReflection.visible = active;
  }

  return {
    setReflections,
    setView(full, indoors, focus) {
      upperWalls.visible = full;
      upperFixtureWall.visible = full || focus;
      ceilingFittings.visible = indoors;
      setReflections(focus);
    },
    dispose() {
      mirror.geometry.dispose();
      mirror.dispose();
      if (screenReflection) {
        screenReflection.geometry.dispose();
        screenReflection.dispose();
      }
    },
  };
}
