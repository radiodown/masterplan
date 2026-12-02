import * as THREE from 'three';
import { furnitureParts, loft, piping, turnedProfile } from './furnitureGeometry.js';

const quarterTurn = Math.PI / 2;

// 손잡이의 깊이와 위아래로 말린 입술을 옆에서 본 단면이다. 앞면은 +Z 방향이다.
function gripChannel(width) {
  const section = new THREE.Shape();
  section.moveTo(-.049, -.027);
  section.lineTo(-.003, -.027);
  section.quadraticCurveTo(-.002, -.023, -.009, -.022);
  section.lineTo(-.029, -.018);
  section.quadraticCurveTo(-.037, -.016, -.037, -.009);
  section.lineTo(-.037, .009);
  section.quadraticCurveTo(-.037, .016, -.029, .018);
  section.lineTo(-.009, .022);
  section.quadraticCurveTo(-.002, .023, -.003, .027);
  section.lineTo(-.049, .027);
  section.closePath();
  return new THREE.ExtrudeGeometry(section, { depth: width, bevelEnabled: false, curveSegments: 6 })
    .rotateY(-quarterTurn).translate(width / 2, 0, 0);
}

export function kitchenFit(part, { w, d, h, color, get }) {
  const panel = get(color, 'powderCoat'), edge = get('#acaeaa', 'satin');
  const cabinet = get('#8c908d', 'brushedSteel'), gasket = get('#343637', 'rubber');
  const grip = get('#343638', 'satin');
  const front = d / 2, split = h * .452, doorWidth = (w - .011) / 2;
  part.box(cabinet, 0, (h + .022) / 2, -.036, w - .006, h - .038, d - .072, .009);
  part.box(gasket, 0, .026, -.013, w - .056, .025, d - .091, .005);
  for (const side of [-1, 1]) {
    const x = side * (doorWidth + .007) / 2;
    for (const [bottom, top] of [[.030, split - .023], [split + .023, h - .003]]) {
      const cy = (bottom + top) / 2, height = top - bottom;
      part.box(gasket, x, cy, front - .069, doorWidth - .009, height - .011, .014, .004);
      part.box(edge, x, cy, front - .035, doorWidth, height, .059, .003);
      part.box(panel, x, cy, front - .004, doorWidth - .0015, height - .0015, .008, .002);
    }
    part.put(grip, gripChannel(doorWidth - .002), x, split, front);
    part.box(gasket, side * (w / 2 - .029), split, front - .024, .022, .049, .036, .008);
    part.box(cabinet, side * (w / 2 - .081), h - .008, front - .092, .131, .016, .084, .006);
    for (const end of [-1, 1]) {
      part.put(gasket, new THREE.CylinderGeometry(.031, .035, .021, 24),
        side * (w / 2 - .074), .0105, end * (d / 2 - .071));
    }
  }
}

export function bespokeDishwasher(part, { w, d, h, color, get }) {
  const door = get(color, 'satinGlass'), steel = get('#969c9e', 'brushedSteel');
  const seal = get('#303332', 'rubber'), controls = get('#35393a', 'lacquer');
  const ink = get('#bdc4c4', 'satin');
  const front = d / 2, back = -d / 2, doorHeight = .706, toe = h - doorHeight;
  const bodyDepth = d - .048, toeFront = front - .082;
  part.box(steel, 0, (h + toe) / 2 - .003, back + bodyDepth / 2, w - .006, h - toe - .006, bodyDepth, .004);
  part.box(seal, 0, (toe + .028) / 2, (back + toeFront) / 2, w - .015, toe - .018, toeFront - back, .005);
  for (const side of [-1, 1]) for (const z of [back + .052, toeFront - .037]) {
    part.put(seal, new THREE.CylinderGeometry(.017, .023, .033, 20), side * (w / 2 - .044), .0165, z);
  }
  const cy = h - doorHeight / 2;
  part.box(seal, 0, cy - .002, front - .046, w - .009, doorHeight - .009, .013, .004);
  part.box(steel, 0, cy, front - .025, w, doorHeight, .039, .0025);
  part.box(door, 0, cy - .0008, front - .003, w - .002, doorHeight - .003, .006, .0016);
  // 닫힌 문에서는 상단 중앙의 가느다란 표시등만 드러나고 조작부는 위쪽 단면에 놓인다.
  part.box(get('#e7efef', 'indicator'), 0, h - .028, front + .0001, .035, .0026, .0005, .0002);
  part.box(controls, 0, h - .0001, front - .025, w - .013, .0012, .034, .0005);
  part.box(seal, .032, h + .00055, front - .025, .077, .0005, .018, .0002);
  part.put(ink, new THREE.TorusGeometry(.003, .00045, 5, 20, Math.PI * 1.65),
    -.245, h + .0007, front - .024, -quarterTurn);
  for (const x of [.112, .153, .194, .235]) {
    part.put(ink, new THREE.PlaneGeometry(.012, .0014), x, h + .0008, front - .025, -quarterTurn);
  }
}

// 세탁조 뒤판의 세 갈래 프레스 성형. 굴곡을 따라 금속 반사가 이어지도록 법선을 공유한다.
function washerBack() {
  const vertices = [], indices = [];
  const rings = 10, segments = 72;
  for (let row = 0; row <= rings; row++) {
    const t = row / rings, r = .021 + .147 * t;
    for (let col = 0; col < segments; col++) {
      const angle = col * 2 * Math.PI / segments;
      const rib = (.5 + .5 * Math.cos(3 * angle + .85 * t)) ** 3;
      const z = -.119 + .016 * t * t + (.045 * rib + .003) * Math.sin(Math.PI * t);
      vertices.push(r * Math.cos(angle), r * Math.sin(angle), z);
      if (row === rings) continue;
      const a = row * segments + col, b = row * segments + (col + 1) % segments;
      indices.push(a, a + segments, b + segments, a, b + segments, b);
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

function drumDoor(get, dryer, bounds) {
  const door = furnitureParts();
  const rubber = get('#323538', 'rubber'), bezel = get('#17191d', 'lacquer');
  const steel = get(dryer ? '#777f84' : '#979fa5', 'metal');
  const grille = get('#737c84', 'perforatedSteel');
  const face = (material, profile) => door.put(material, turnedProfile(profile), 0, 0, 0, quarterTurn);
  face(rubber, [[.264, -.001], [.288, 0], [.294, .006], [.293, .015], [.27, .018]]);
  face(bezel, [[.283, .004], [.295, .007], [.298, .011], [.298, .032], [.296, .039],
    [.292, .044], [.282, .046], [.206, .048], [.189, .051], [.182, .051], [.181, .045]]);
  face(rubber, [[.184, .051], [.181, .054], [.177, .052], [.170, .036], [.165, .031]]);
  face(steel, [[.174, .044], [.172, .046], [.169, .041], [.164, .034], [.161, .030]]);
  face(rubber, [[.166, .036], [.157, .025], [.153, .012], [.155, -.001], [.163, -.011], [.164, -.023]]);
  face(grille, [[.162, -.014], [.166, -.021], [.171, -.037], [.171, -.089], [.166, -.104]]);
  if (dryer) {
    face(grille, [[.167, -.103], [.158, -.108], [.147, -.115], [.052, -.118], [0, -.114]]);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + .17;
      door.put(steel, new THREE.BoxGeometry(.008, .128, .006).rotateZ(angle),
        -.094 * Math.sin(angle), .094 * Math.cos(angle), -.108);
    }
    face(steel, [[.046, -.115], [.044, -.104], [.034, -.101], [.026, -.107], [0, -.108]]);
  } else {
    door.put(steel, washerBack(), 0, 0, 0);
    face(steel, [[.026, -.117], [.029, -.109], [.022, -.100], [.013, -.097], [0, -.098]]);
  }
  face(get('#222b39', 'smokedGlass'), [[.183, .053], [.168, .056], [.130, .059], [.066, .062], [0, .063]]);
  return door.finish(bounds);
}

// 편집 시에는 타공 둘레만 도어와 함께 축소하고 강판 외곽은 본체 치수를 따른다.
function drumPanel(steel, w, h, bottom, top, center) {
  const panel = new THREE.Shape(), hole = new THREE.Path(), r = .22;
  panel.moveTo(-w / 2, bottom - center);
  panel.lineTo(w / 2, bottom - center);
  panel.lineTo(w / 2, top - center);
  panel.lineTo(-w / 2, top - center);
  panel.closePath();
  hole.absarc(0, 0, r, 0, 2 * Math.PI, true);
  panel.holes.push(hole);
  const geometry = new THREE.ShapeGeometry(panel, 40);
  const position = geometry.attributes.position;
  const insetX = new Float32Array(position.count * 3), insetY = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    if (Math.abs(Math.hypot(x, y) - r) < .0001) {
      insetX[3 * i] = -x / w;
      insetY[3 * i + 1] = -y / h;
    }
  }
  geometry.scale(1 / w, 1 / h, 1);
  geometry.morphAttributes.position = [new THREE.BufferAttribute(insetX, 3), new THREE.BufferAttribute(insetY, 3)];
  geometry.morphTargetsRelative = true;
  const mesh = new THREE.Mesh(geometry, steel);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function onebody(part, { w, d, h, color, bodyFinish, get }) {
  const steel = bodyFinish ? get(color, bodyFinish)
    : get(new THREE.Color(color).lerp(new THREE.Color('#878b8d'), .34).getHex(), 'brushedSteel');
  const shadow = get('#292c2e', 'rubber'), bezel = get('#191c20', 'lacquer');
  const front = d / 2 - .063, back = -d / 2, depth = front - back;
  const sideFace = w / 2 - .003, centerBand = 1.045;
  const units = [[.016, .966, .519], [1.124, h, 1.478]];
  part.box(shadow, 0, .020, -.027, w - .044, .040, d - .102, .007);
  part.box(shadow, 0, h / 2, (back + front - .20) / 2, w - .014, h - .014, depth - .20, .005);
  part.box(shadow, 0, centerBand, (back + front) / 2, w - .011, .164, depth - .006, .004);
  part.box(steel, 0, centerBand, (back + front) / 2, w, .146, depth, .004);
  for (const [bottom, top] of units) {
    const cy = (top + bottom) / 2, height = top - bottom;
    for (const side of [-1, 1]) {
      part.box(steel, side * (sideFace - .003), cy, (back + front - .002) / 2, .006, height, depth - .002, .002);
      part.box(steel, 0, cy + side * (height - .006) / 2, (back + front - .002) / 2, w - .015, .006, depth - .002, .002);
    }
    part.box(steel, 0, cy, back + .003, w - .015, height - .01, .006, .002);
  }
  for (const side of [-1, 1]) {
    for (const [cy, height] of [[.49, .77], [1.51, .59]]) {
      const rib = piping(height, d * .69, .058, .003).rotateZ(quarterTurn);
      part.put(steel, rib, side * (sideFace - .0008), cy, -.036);
      const inner = piping(height - .068, d * .69 - .063, .045, .0022).rotateZ(quarterTurn);
      part.put(steel, inner, side * (sideFace - .0006), cy, -.036);
    }
  }
  for (const [x, y, width, height] of [[-.212, .892, .192, .098], [-.157, .084, .151, .121]]) {
    part.box(shadow, x, y, front + .0005, width + .005, height + .005, .0035, .002);
    part.box(steel, x, y, front + .002, width, height, .003, .002);
  }
  part.box(shadow, 0, centerBand, front + .001, .199, .109, .005, .003);
  part.box(bezel, 0, centerBand, front + .0045, .195, .105, .006, .003);
  part.put(get('#ffffff', 'lcd'), new THREE.PlaneGeometry(.155, .087), 0, centerBand, front + .0077);
  const ink = get('#899397', 'satin');
  part.put(ink, new THREE.TorusGeometry(.0039, .00055, 5, 20, Math.PI * 1.7).rotateZ(Math.PI * .65),
    -.086, centerBand + .028, front + .0078);
  part.box(ink, -.086, centerBand + .032, front + .0078, .001, .005, .0006);

  // 모델 원점을 공유하되 도어를 각각의 회전축 중심에 두어 편집 치수에서도 원형을 유지한다.
  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, back), new THREE.Vector3(w / 2, h, d / 2));
  const root = part.finish(bounds);
  for (const [bottom, top, center] of units) {
    const panel = drumPanel(steel, w, h, bottom, top, center);
    const door = drumDoor(get, top === h, bounds);
    door.position.set(0, center / h, front / d);
    panel.position.copy(door.position);
    root.add(panel, door);
  }
  return root;
}

export function fitOnebodyDoors(root, { width, height }, [catalogWidth, , catalogHeight]) {
  const sx = (width ?? catalogWidth) / catalogWidth, sy = (height ?? catalogHeight) / catalogHeight;
  const fit = Math.min(sx, sy);
  for (const child of root.children) {
    if (child.isGroup) child.scale.set(fit / sx, fit / sy, 1);
    if (child.morphTargetInfluences) {
      child.morphTargetInfluences[0] = 1 - fit / sx;
      child.morphTargetInfluences[1] = 1 - fit / sy;
    }
  }
}

// 전면의 도킹 입구는 비워 두고, 둥근 모서리를 돌아 양옆과 뒷벽을 한 장으로 잇는다.
function dockWalls(width, depth, radius, height) {
  const path = new THREE.Shape(), x = width / 2, y = depth / 2, t = .004;
  function outline(w, d, r, reverse) {
    const sign = reverse ? -1 : 1;
    path.lineTo(sign * (w - r), -d);
    path.quadraticCurveTo(sign * w, -d, sign * w, -d + r);
    path.lineTo(sign * w, d - r);
    path.quadraticCurveTo(sign * w, d, sign * (w - r), d);
    path.lineTo(-sign * (w - r), d);
    path.quadraticCurveTo(-sign * w, d, -sign * w, d - r);
    path.lineTo(-sign * w, -d + r);
    path.quadraticCurveTo(-sign * w, -d, -sign * (w - r), -d);
  }
  path.moveTo(x - radius, -y);
  outline(x, y, radius, false);
  outline(x - t, y - t, radius - t, true);
  path.closePath();
  const wall = new THREE.ExtrudeGeometry(path, { depth: height, bevelEnabled: false, curveSegments: 10 }).rotateX(-quarterTurn);
  const p = wall.attributes.position, n = wall.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > .5) continue;
    const dx = p.getX(i) - THREE.MathUtils.clamp(p.getX(i), radius - x, x - radius);
    const dz = p.getZ(i) - THREE.MathUtils.clamp(p.getZ(i), radius - y, y - radius);
    const dot = dx * n.getX(i) + dz * n.getZ(i);
    if (Math.abs(dot) < .001) continue;
    const length = Math.hypot(dx, dz) * Math.sign(dot);
    n.setXYZ(i, dx / length, 0, dz / length);
  }
  return wall;
}

function dockFront(halfWidth, opening, height) {
  const arch = new THREE.Shape(), top = .132, corner = .021;
  arch.moveTo(-halfWidth, 0);
  arch.lineTo(-halfWidth, height);
  arch.lineTo(halfWidth, height);
  arch.lineTo(halfWidth, 0);
  arch.lineTo(opening, 0);
  arch.lineTo(opening, top - corner);
  arch.quadraticCurveTo(opening, top, opening - corner, top);
  arch.lineTo(corner - opening, top);
  arch.quadraticCurveTo(-opening, top, -opening, top - corner);
  arch.lineTo(-opening, 0);
  arch.closePath();
  return new THREE.ExtrudeGeometry(arch, { depth: .004, bevelEnabled: false, curveSegments: 10 });
}

function roundRectangle(path, width, depth, radius, offset = 0) {
  const x = width / 2, top = offset + depth / 2, bottom = offset - depth / 2;
  path.moveTo(radius - x, bottom);
  path.lineTo(x - radius, bottom);
  path.quadraticCurveTo(x, bottom, x, bottom + radius);
  path.lineTo(x, top - radius);
  path.quadraticCurveTo(x, top, x - radius, top);
  path.lineTo(radius - x, top);
  path.quadraticCurveTo(-x, top, -x, top - radius);
  path.lineTo(-x, bottom + radius);
  path.quadraticCurveTo(-x, bottom, radius - x, bottom);
  path.closePath();
}

function dockCover(outline, opening) {
  const plate = new THREE.Shape(), hole = new THREE.Path();
  roundRectangle(plate, ...outline);
  roundRectangle(hole, ...opening);
  plate.holes.push(hole);
  return new THREE.ExtrudeGeometry(plate, { depth: .005, bevelEnabled: false, curveSegments: 10 }).rotateX(-quarterTurn);
}

function robotVacuum(part, get, color, cz, base) {
  const shell = get(color, 'dockedSatin');
  const rubber = get('#303231', 'rubber'), optics = get('#25282b', 'lacquer');
  // 도크 안에 가려진 부분에서 앞쪽으로 나올수록 본체에 닿는 간접광이 증가한다.
  function casing(profile, centerZ = cz, segments = 72) {
    const geometry = turnedProfile(profile, segments), p = geometry.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const light = .23 + .77 * THREE.MathUtils.smoothstep(p.getZ(i) + centerZ, -.040, .155);
      colors.fill(light, i * 3, i * 3 + 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    part.put(shell, geometry, 0, base, centerZ);
  }
  // 로봇 단품은 359 × 364 × 100 mm로, 앞쪽 카메라 창까지 도크 안에 들어간다.
  const body = (material, profile) => part.put(material, turnedProfile(profile, 72), 0, base, cz);
  body(rubber, [[0, 0], [.142, 0], [.171, .007], [.177, .014], [.178, .028], [.174, .032]]);
  casing([[.174, .013], [.178, .015], [.1795, .020], [.1795, .071], [.178, .075], [.172, .077], [0, .077]]);
  body(optics, [[.174, .074], [.177, .075], [.177, .078], [.171, .080], [0, .080]]);
  casing([[.172, .078], [.174, .079], [.172, .081], [.159, .082], [.107, .082], [.054, .082], [0, .082]]);
  const turretZ = cz + .042;
  part.put(optics, turnedProfile([[.028, .081], [.030, .083], [.029, .093], [.025, .096], [0, .096]], 44), 0, base, turretZ);
  casing([[.023, .093], [.024, .095], [.024, .098], [.022, .100], [0, .100]], turretZ, 44);
  const marking = get('#95948c', 'satin');
  part.put(marking, new THREE.PlaneGeometry(.337, .0008), 0, base + .0822, cz + .011, -quarterTurn);
  part.put(marking, new THREE.TorusGeometry(.0027, .00035, 5, 20, Math.PI * 1.7).rotateZ(Math.PI * .65),
    -.012, base + .0823, cz + .113, -quarterTurn);
  part.put(marking, new THREE.PlaneGeometry(.0006, .003), -.012, base + .0824, cz + .111, -quarterTurn);
  part.put(marking, new THREE.RingGeometry(.003, .0035, 4).rotateZ(Math.PI / 4), .012, base + .0823, cz + .113, -quarterTurn);
  for (const side of [-1, 1]) {
    for (const angle of [.70, 1.35]) {
      part.put(optics, new THREE.CylinderGeometry(.1798, .1798, .011, 10, 1, true, side * angle - .095, .19),
        0, base + .058, cz);
    }
  }
  const windowZ = cz + .180;
  part.box(rubber, 0, base + .046, windowZ - .002, .070, .064, .010, .003);
  part.box(optics, 0, base + .048, windowZ + .0035, .060, .049, .002, .001);
  part.put(get('#485864', 'metal'), new THREE.TorusGeometry(.006, .0014, 6, 24), .010, base + .057, windowZ + .0047);
  part.put(optics, new THREE.CircleGeometry(.0048, 24), .010, base + .057, windowZ + .005);
  part.box(rubber, 0, base + .036, windowZ + .0048, .047, .006, .001);
}

export function jetBot(part, { w, d, h, color, get }) {
  const pearl = new THREE.Color(color).lerp(new THREE.Color('#efefec'), .66).getHex();
  const shell = get(pearl, 'satin'), graphite = get('#393a38', 'rubber'), lid = get('#454644', 'satin');
  const back = -d / 2, front = .074, stationDepth = front - back, cz = (front + back) / 2;
  const radius = .026, foot = .011, wallHeight = h - foot - .006, opening = .191;
  part.put(shell, dockWalls(w, stationDepth, radius, wallHeight), 0, foot, cz);
  part.put(shell, dockFront(w / 2 - radius, opening, wallHeight), 0, foot, front - .004);
  part.put(graphite, dockFront(w / 2 - radius, opening - .003, wallHeight - .004), 0, foot, front - .008);
  part.box(graphite, 0, .079, back + .047, w - .011, .142, .082, .008);
  part.box(graphite, 0, .147, cz, w - .010, .013, stationDepth - .014, .004);
  for (const side of [-1, 1]) {
    part.box(graphite, side * (opening + .005), .073, cz, .012, .135, stationDepth - .017, .002);
  }
  const topW = w - .021, topD = stationDepth - .018;
  // 테두리 안의 어두운 받침이 물통 뚜껑 사이 이음과 손가락 홈 바닥으로 보인다.
  part.put(shell, dockCover([w, stationDepth, radius], [topW, topD, .017]), 0, h - .006, cz);
  part.put(graphite, loft([[h - .011, w - .009, stationDepth - .009], [h - .006, w - .009, stationDepth - .009]], .018), 0, 0, cz);
  const tankWidth = topW / 3;
  for (const col of [-1, 0, 1]) {
    const x = col * tankWidth;
    const cover = dockCover([tankWidth - .002, topD - .003, .010], [tankWidth - .018, .013, .004, -.034]);
    part.put(lid, cover, x, h - .005, cz);
  }

  const trayDepth = d - .026, trayZ = d / 2 - trayDepth / 2;
  const tray = loft([[0, w - .079, trayDepth - .008], [.004, w - .073, trayDepth],
    [.017, w - .078, trayDepth - .005]], .019);
  const points = tray.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const slope = THREE.MathUtils.smoothstep(points.getZ(i), trayDepth / 2 - .10, trayDepth / 2);
    points.setY(i, points.getY(i) * (1 - .72 * slope));
  }
  tray.computeVertexNormals();
  part.put(graphite, tray, 0, 0, trayZ);
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
    const z = d / 2 - .010 - i * .006;
    const slope = THREE.MathUtils.smoothstep(z, d / 2 - .10, d / 2);
    part.put(lid, new THREE.BoxGeometry(.039, .0014, .0018), side * .130, .017 * (1 - .72 * slope) + .0005, z);
  }
  robotVacuum(part, get, pearl, .046, .017);
}
