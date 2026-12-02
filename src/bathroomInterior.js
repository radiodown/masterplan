import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { bathrooms, doors, interiorCeilingHeight, structure } from './floorPlan84b.js';
import { addShowerEnclosure } from './showerEnclosure.js';
import { bakeVanityLight } from './bathroomLighting.js';
import { makeMirrorMaterial } from './bathroomMirror.js';
import lighting84b from './interiorLighting84b.json' with { type: 'json' };

// 금속 수전에는 타일 벽과 긴 조명에서 오는 하이라이트를 줍니다.
function metalEnvironment() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, color] of [[0, '#fbf9f6'], [.32, '#ded8d0'], [.50, '#97928a'], [.57, '#494542'], [1, '#b5aca2']]) {
    gradient.addColorStop(stop, color);
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(42, 31, 193, 11);
  ctx.fillStyle = '#ffead3';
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

export function makeBathroomFinishes(loader = new THREE.TextureLoader()) {
  const environment = metalEnvironment();
  const contactMap = contactTexture();
  const textures = [environment, contactMap];
  const mirrorPanoramas = {};
  for (const id of Object.keys(bathrooms)) {
    // 이미지가 준비될 때까지 수전과 같은 환경 맵을 공유한다.
    const panorama = new THREE.Uniform(environment);
    const map = loader.load(new URL(`./assets/bathroom/${id}-mirror.webp`, import.meta.url).href,
      loaded => { panorama.value = loaded; });
    map.colorSpace = THREE.SRGBColorSpace;
    textures.push(map);
    mirrorPanoramas[id] = panorama;
  }
  const standard = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const glaze = new THREE.MeshPhysicalMaterial({ color: 0xf1efed, vertexColors: true, roughness: .26, clearcoat: .24,
    clearcoatRoughness: .18, envMap: environment, envMapIntensity: .22 });
  const stone = standard(0xd3c8b9, .57);
  const chrome = standard(0xf5f5f5, .16, { metalness: .94, envMap: environment, envMapIntensity: 1.05 });
  const satin = standard(0xacaaa5, .35, { metalness: .7, envMap: environment });
  const shadow = standard(0x504b46, .65);
  const contact = new THREE.MeshBasicMaterial({ color: 0x4b4138, alphaMap: contactMap, transparent: true, opacity: .34, depthWrite: false });
  const white = standard(0xf2eee8, .54, { emissive: 0x56514c });
  const ceilingPanel = standard(0xf4f1ee, .44, { envMap: environment, envMapIntensity: .32, emissive: 0x8e8076 });
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xfff7ed });
  diffuser.color.multiplyScalar(4.5);
  const stripDiffuser = new THREE.MeshBasicMaterial({ color: 0xffdfba });
  stripDiffuser.color.multiplyScalar(2.8);
  const clearGlass = standard(0xe6eeeb, .07, { metalness: .18, envMap: environment,
    transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide });
  clearGlass.forceSinglePass = true;
  const glassEdge = standard(0xabc4bb, .20, { metalness: .34, envMap: environment, transparent: true, opacity: .63, depthWrite: false });
  const materials = { glaze, stone, chrome, satin, shadow, contact,
    white, ceilingPanel, diffuser, stripDiffuser, clearGlass, glassEdge };
  if (!THREE.UniformsLib.LTC_HALF_1) RectAreaLightUniformsLib.init();
  return { ...materials, mirrorPanoramas, dispose() {
    for (const material of Object.values(materials)) material.dispose();
    for (const texture of textures) texture.dispose();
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
  const { glaze, stone, chrome, satin, shadow, contact, white, diffuser } = finishes;
  const wall = hasShowerEnclosure ? finishes.primaryWall : finishes.wall;
  const upperWalls = new THREE.Group(), upperFixtureWall = new THREE.Group(), ceilingFittings = new THREE.Group();
  const lights = new THREE.Group();
  room.add(upperWalls, upperFixtureWall, ceilingFittings, lights);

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

  const shelfTop = 1.035, mirrorBottom = 1.39, mirrorTop = interiorCeilingHeight - .045;
  const start = wetDepth + .012, end = length - .012;
  const centerZ = (start + end) / 2, mirrorX = .163;
  const stripX = mirrorX - .055, stripSpan = end - start - .050, stripWidth = .026;
  const stripOutput = 48, ceilingOutput = 23;
  const vanityLight = linearLight(0xffcb98, stripOutput, stripSpan, stripWidth, stripX, mirrorBottom - .006, centerZ, -.45);
  vanityLight.name = '거울장 하부 조명';
  lights.add(vanityLight);
  const tileOffset = .002;
  const wash = bakeVanityLight(vanityLight, shelfTop, tileOffset);
  wall.lightMap = wash.texture;
  wall.vertexColors = true;

  // 실내 쪽 면만 덮어서 문과 벽의 절개선이 건축 모델을 그대로 따릅니다.
  function tiledFace(ax, az, bx, bz, bottom, top, parent = room, underShelf = false) {
    const run = Math.hypot(bx - ax, bz - az);
    const u = ax !== bx ? ax * Math.sign(bx - ax) : az * Math.sign(bz - az);
    const backing = ax === 0 && bx === 0;
    // 선반 바로 밑 접촉 그림자는 타일 면에 넣어 절개 보기에서도 이어지게 한다.
    const rows = underShelf ? [[bottom, 1], [top - .16, 1], [top - .06, .92], [top - .02, .75], [top, .56]]
      : [[bottom, 1], [top, 1]];
    const positions = [], tileUVs = [], washUVs = [], colors = [], indices = [];
    for (const [y, shade] of rows) {
      const i = positions.length / 3;
      positions.push(ax, y, az, bx, y, bz);
      tileUVs.push(u, y, u + run, y);
      if (backing) washUVs.push(...wash.uv(az, y), ...wash.uv(bz, y));
      else washUVs.push(0, 0, 0, 0);
      colors.push(shade, shade, shade, shade, shade, shade);
      if (i > 0) indices.push(i - 2, i - 1, i + 1, i - 2, i + 1, i);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(tileUVs, 2));
    geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(washUVs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const face = mesh(geometry, wall);
    face.position.set(-(bz - az) * tileOffset / run, 0, (bx - ax) * tileOffset / run);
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

  block([.003, wetDepth, .101, length], .016, shelfTop - .028, stone);
  tiledFace(.101, length, .101, wetDepth, .016, shelfTop - .028, room, true);
  rounded([.004, start - .005, .185, end + .005], shelfTop - .028, shelfTop, .004, stone);
  rounded([.005, start, mirrorX, end], mirrorBottom, mirrorTop, .005, satin);
  const mirrorY = (mirrorTop + mirrorBottom) / 2;
  const mirror = mesh(new THREE.PlaneGeometry(end - start - .008, mirrorTop - mirrorBottom - .008),
    makeMirrorMaterial(finishes.mirrorPanoramas[roomId], { centerZ, centerY: mirrorY, length, depth: width - mirrorX }));
  mirror.position.set(mirrorX + .001, mirrorY, centerZ);
  mirror.rotation.y = Math.PI / 2;
  block([mirrorX, centerZ - .0018, mirrorX + .003, centerZ + .0018], mirrorBottom + .003, mirrorTop - .003, shadow);

  const stripRect = [stripX - stripWidth / 2, centerZ - stripSpan / 2, stripX + stripWidth / 2, centerZ + stripSpan / 2];
  block(stripRect, mirrorBottom - .005, mirrorBottom, finishes.stripDiffuser);

  function basin() {
    const z = 1.276;
    shadeContact(.1045, .61, z, .66, .68, true);
    shadeContact(.34, .017, z, .62, .70);
    if (!hasShowerEnclosure) {
      ceramic([
        [.354, [.106, z - .104, .244, z + .104], 5, .76],
        [.38, [.103, z - .118, .262, z + .118], 6, .87],
        [.59, [.101, z - .137, .302, z + .137], 7, .94],
        [.647, [.101, z - .154, .317, z + .154], 7, .91],
      ], glaze);
    }
    // 부부욕실 세면기의 긴 앞치마는 윗테두리에서 아랫면까지 한 장의 도기로 이어집니다.
    const apron = hasShowerEnclosure ? [
      [.455, [.107, 1.086, .458, 1.467], 8, .82],
      [.465, [.104, 1.077, .476, 1.476], 9, .91],
      [.631, [.101, 1.048, .506, 1.505], 11, .94],
    ] : [
      [.631, [.106, 1.087, .419, 1.466], 5, .76],
      [.647, [.103, 1.076, .446, 1.477], 6, .88],
    ];
    ceramic([
      ...apron, [.766, [.101, 1.022, .536, 1.531], 11, .96],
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
    if (hasShowerEnclosure) rod([.149, .834, z], [.149, .949, z], .023, chrome);
    else rounded([.127, z - .021, .172, z + .021], .834, .949, .006, chrome);
    rounded([.143, z - .018, .249, z + .018], .912, .937, .005, chrome);
    rod([.231, .908, z], [.231, .912, z], .012, satin);
    rounded([.124, z - .012, .204, z + .012], .952, .961, .004, chrome);
    if (hasShowerEnclosure) {
      block([.572, 1.133, .628, 1.247], .0155, .018, satin);
      block([.575, 1.137, .625, 1.243], .018, .019, shadow);
      block([.581, 1.144, .619, 1.236], .019, .020, satin);
    } else {
      floorDrain(.60, 1.19, shadow, satin);
    }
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
    const railX = hasShowerEnclosure ? x : inset + .059;
    const wandZ = railZ + (hasShowerEnclosure ? .084 : .023);
    if (!hasShowerEnclosure) {
      for (const y of [headHeight - .805, headHeight - .045]) {
        rod([inset, y, railZ], [inset + .009, y, railZ], .027, satin);
        rod([inset + .009, y, railZ], [railX, y, railZ], .016, chrome);
      }
      rod([railX, headHeight - .85, railZ], [railX, headHeight + .005, railZ], .010, chrome);
    }
    rod([railX, headHeight - .22, railZ], [railX, headHeight - .175, railZ], .018, satin);
    rod([railX, headHeight - .198, railZ], [railX + .047, headHeight - .198, wandZ], .013, chrome);
    const wand = [railX + .04, headHeight - .25, wandZ];
    const head = new THREE.Vector3(railX + .137, headHeight, wandZ);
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
    metalHose(hosePoints, .008);
    rod([x, mixerY - .053, outletZ], [x, mixerY - .019, outletZ], .012, chrome);
    rod([wand[0], wand[1] - .035, wand[2]], wand, .011, chrome);
  }

  function metalHose(points, radius) {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const rings = Math.ceil(path.getLength() / .009) * 3;
    const hose = new THREE.TubeGeometry(path, rings, radius, 8, false);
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
  }

  function cleaningSprayer() {
    const wallX = .104, z = 1.675;
    rod([wallX, .58, z + .047], [.119, .58, z + .047], .026, satin);
    rod([.119, .58, z + .047], [.173, .58, z + .047], .014, chrome);
    rod([.164, .552, z + .047], [.164, .589, z + .047], .013, satin);
    rod([wallX, .835, z], [.150, .835, z], .016, chrome);
    rod([.146, .824, z], [.169, .846, z], .018, satin);
    rod([.158, .775, z], [.176, .903, z], .012, chrome);
    rod([.176, .903, z], [.206, .900, z], .014, chrome);
    rod([.205, .900, z], [.216, .887, z], .012, satin);
    rounded([.169, z - .007, .179, z + .007], .836, .891, .003, chrome);
    metalHose([[.164, .553, z + .047], [.173, .391, z + .080], [.197, .245, z + .065],
      [.218, .211, z + .002], [.217, .271, z - .071], [.184, .509, z - .051], [.158, .775, z]], .0065);
  }

  basin();
  toilet();
  if (hasShowerEnclosure) {
    cleaningSprayer();
    addShowerEnclosure(room, plan, finishes, { mesh, block, rounded, rod, floorDrain, handShower });
  } else {
    tubAndShower();
  }
  const lampX = width * .50, lampZ = centerZ, top = interiorCeilingHeight;
  const ceilingShape = new THREE.Shape();
  ceilingShape.moveTo(inset, 0).lineTo(width, 0).lineTo(width, length).lineTo(0, length)
    .lineTo(0, wetDepth).lineTo(inset, wetDepth).closePath();
  const ceiling = mesh(new THREE.ShapeGeometry(ceilingShape).rotateX(Math.PI / 2), finishes.ceilingPanel);
  ceiling.position.y = top - .002;
  ceilingFittings.add(ceiling);
  const panelSpan = 1.18, panelWidth = .20;
  const panel = [lampX - panelWidth / 2, lampZ - panelSpan / 2, lampX + panelWidth / 2, lampZ + panelSpan / 2];
  ceilingFittings.add(rounded([panel[0] - .007, panel[1] - .007, panel[2] + .007, panel[3] + .007],
    top - .016, top - .002, .004, white));
  ceilingFittings.add(rounded(panel, top - .019, top - .015, .002, diffuser));
  const ceilingLight = linearLight(lighting84b.colors.bathCeiling, ceilingOutput, panelSpan, panelWidth, lampX, top - .020, lampZ, 0);
  ceilingLight.name = '욕실 천장등';
  lights.add(ceilingLight);
  const vent = mesh(new THREE.CylinderGeometry(.091, .091, .006, 48), satin);
  vent.position.set(width * .63, top - .007, wetDepth * .42);
  const cap = mesh(new THREE.CylinderGeometry(.087, .084, .009, 48), white);
  cap.position.copy(vent.position);
  cap.position.y -= .006;
  ceilingFittings.add(vent, cap);

  function setLightLevel(lightLevel) {
    lights.visible = lightLevel > 0;
    ceilingLight.intensity = ceilingOutput * lightLevel;
    vanityLight.intensity = stripOutput * lightLevel;
    // 절개 보기의 확산광과 실제 광원을 교차시켜 타일에 같은 빛이 두 번 더해지지 않게 한다.
    wall.lightMapIntensity = 1 - lightLevel;
  }
  setLightLevel(0);

  return {
    setWalkPosition(fromDoor, z) {
      const withinLength = z >= 0 && z <= length;
      const inside = withinLength && fromDoor >= 0 && fromDoor <= width;
      const doorDistance = Math.hypot(fromDoor, Math.max(openingStart - z, 0, z - length));
      const level = inside ? 1 : 1 - THREE.MathUtils.smoothstep(doorDistance, 0, .90);
      setLightLevel(level);
    },
    setView(full, indoors, focus) {
      upperWalls.visible = full;
      upperFixtureWall.visible = full || focus;
      ceilingFittings.visible = indoors;
      setLightLevel(focus ? 1 : 0);
    },
    dispose() {
      wash.texture.dispose();
      mirror.material.dispose();
    },
  };
}
