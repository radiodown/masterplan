import * as THREE from 'three';
import { furnitureParts, turnedProfile } from './furnitureGeometry.js';

function outline(width, height, bottom, r) {
  const s = new THREE.Shape(), x = width / 2, top = bottom + height;
  s.moveTo(-x + r, bottom);
  s.lineTo(x - r, bottom); s.quadraticCurveTo(x, bottom, x, bottom + r);
  s.lineTo(x, top - r); s.quadraticCurveTo(x, top, x - r, top);
  s.lineTo(-x + r, top); s.quadraticCurveTo(-x, top, -x, top - r);
  s.lineTo(-x, bottom + r); s.quadraticCurveTo(-x, bottom, -x + r, bottom);
  return s;
}

function panel(shape, depth, holes = []) {
  for (const [x, y, radius] of holes) {
    const hole = new THREE.Path();
    hole.absarc(x, y, radius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 32 });
}

// 네 판재의 무늬목 결은 각 모서리에서 연귀 이음으로 만나고 전면 안쪽 턱까지 이어진다.
function walnutCase(w, h, back, front) {
  const profile = [[0, back + .0015], [0, front - .001], [.001, front], [.006, front],
    [.008, front - .002], [.015, front - .014], [.016, front - .020], [.016, back + .004]];
  const positions = [], uv = [], indices = [];
  function rim(inset, z) {
    const x = w / 2 - inset, y = inset, t = h - inset, r = .0015;
    return [[-x + r, y, z], [x - r, y, z], [x, y + r, z], [x, t - r, z],
      [x - r, t, z], [-x + r, t, z], [-x, t - r, z], [-x, y + r, z]];
  }
  const rings = profile.map(([inset, z]) => rim(inset, z));
  const acrossScale = Math.min(2.9, .87 / (front - back)), alongScale = Math.min(2.5, .86 / Math.max(w, h));
  for (let side = 0; side < 8; side++) {
    const next = (side + 1) % 8, horizontal = side === 0 || side === 4;
    for (let row = 0; row < rings.length - 1; row++) {
      const first = positions.length / 3;
      for (const [level, corner] of [[row, side], [row, next], [row + 1, next], [row + 1, side]]) {
        const [x, y, z] = rings[level][corner];
        positions.push(x, y, z);
        const across = z - back + profile[level][0], along = horizontal ? x + w / 2 : y;
        uv.push(.035 + across * acrossScale + .008 * side, .045 + along * alongScale + .013 * side);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function axial(part, mat, x, y, z, section, rear = false, segments = 64, scale = 1) {
  const geometry = turnedProfile(section, segments);
  if (scale !== 1) geometry.scale(scale, scale, scale);
  part.put(mat, geometry, x, y, z, rear ? -Math.PI / 2 : Math.PI / 2);
}

function coneDriver(part, get, face, y, rim, pistonScale, cone, wovenCap = false) {
  const roll = .080 * pistonScale, screws = rim - .006;
  const piston = (material, section) => axial(part, material, 0, y, face, section, false, 64, pistonScale);
  axial(part, get('#292a29', 'satin'), 0, y, face, [[roll - .003, -.002], [rim - .002, -.002], [rim, 0],
    [rim - .0005, .0026], [rim - .003, .0038], [roll - .002, .0038], [roll - .004, .002]]);
  piston(get('#242525', 'rubber'), [[.080, .0025], [.078, .004], [.076, .0078],
    [.073, .0097], [.070, .010], [.067, .0082], [.064, .0033], [.0615, .002]]);
  piston(cone, [[.064, .0028], [.061, .0014],
    [.052, -.004], [.038, -.012], [.025, -.017], [0, -.018]]);
  if (wovenCap) piston(cone, [[.0295, -.0155], [.028, -.013], [.022, -.009], [.014, -.006], [0, -.005]]);
  else piston(get('#252626', 'fabric'), [[.029, -.014], [.027, -.009], [.022, -.002], [.015, .003], [.008, .0057], [0, .0065]]);
  for (let i = 0; i < 6; i++) {
    const x = screws * Math.sin(i * Math.PI / 3), sy = y + screws * Math.cos(i * Math.PI / 3);
    axial(part, get('#202120', 'metal'), x, sy, face + .0038,
      [[0, 0], [.0035, 0], [.0036, .0008], [.0028, .0014], [0, .0014]], false, 20);
    axial(part, get('#111211', 'rubber'), x, sy, face + .0053, [[.0015, 0], [0, 0]], false, 6);
  }
}

const badgeMaterial = get => get('#fff8e7', 'wharfedaleBadge');

const tweeterX = -.014;
function tweeter(part, get, face, y) {
  const x = tweeterX, dark = get('#222322', 'satin');
  part.put(dark, panel(outline(.123, .095, y - .0475, .0055), .002, [[x, y, .036]]), 0, 0, face);
  axial(part, dark, x, y, face + .002, [[.037, 0], [.036, .0015], [.030, -.002],
    [.016, -.006], [.012, -.005], [0, -.005]]);
  axial(part, get('#343633', 'fabric'), x, y, face, [[.0125, -.002], [.0115, .002],
    [.008, .006], [.004, .0082], [0, .0088]]);
  axial(part, get('#30312e', 'tweeterMesh'), x, y, face + .002, [[.037, 0], [.0365, .0015],
    [.033, .0053], [.026, .0087], [.017, .011], [.008, .0123], [0, .0126]]);
  part.put(badgeMaterial(get), new THREE.PlaneGeometry(.030, .018), .042, y, face + .0022);
}

function portedBack(part, get, wood, w, h, back, portX, portY, portScale) {
  const ports = [-portX, portX].map(x => [x, portY, .0214 * portScale]);
  const board = panel(outline(w - .0006, h - .0006, .0003, .0028), .007, ports);
  const coords = board.attributes.position, uv = board.attributes.uv;
  const across = Math.min(3.2, .89 / w), along = Math.min(2.6, .94 / h);
  for (let i = 0; i < coords.count; i++) uv.setXY(i, .10 + (coords.getX(i) + w / 2) * across, .05 + coords.getY(i) * along);
  part.put(wood, board, 0, 0, back);
  for (const [x, y] of ports) {
    axial(part, get('#262725', 'satin'), x, y, back, [[.0208, -.0015], [.0224, -.0004], [.0224, .0010],
      [.021, .0015], [.0196, .0003], [.0187, -.0012]], true, 64, portScale);
    axial(part, get('#0c0d0c', 'portLining'), x, y, back, [[.0189, -.0011], [.0176, -.0035],
      [.0161, -.010], [.0161, -.061], [0, -.061]], true, 64, portScale);
  }
}

function dentonTerminals(part, get, back) {
  const rubber = get('#1c1d1c', 'rubber');
  const brass = get('#c29f60', 'metal'), silver = get('#c8c6ba', 'metal');
  part.box(brass, 0, .125, back - .00045, .1415, .142, .0009, .0004);
  part.put(get('#fff7df', 'dentonPlate'), new THREE.PlaneGeometry(.1405, .141),
    0, .125, back - .00094, 0, Math.PI);
  part.box(rubber, 0, .104, back - .0013, .039, .099, .0026, .0012);
  for (const [x, y] of [[.0063, .1135], [-.0063, .0925]]) {
    part.box(brass, x, y, back - .0031, .004, .045, .001, .0004);
  }
  for (const [index, y] of [.135, .114, .092, .071].entries()) {
    const positive = index % 2 === 0, x = positive ? .0063 : -.0063;
    axial(part, get(positive ? '#873c32' : '#242523', 'satin'), x, y, back,
      [[0, .0025], [.008, .0025], [.008, .0047], [0, .0047]], true, 32);
    axial(part, silver, x, y, back, [[.004, .004], [.0077, .0045], [.008, .0058],
      [.0076, .0097], [.0065, .012], [.0031, .012], [.0025, .0111], [.0025, .005]], true, 32);
    axial(part, rubber, x, y, back, [[.0026, .0052], [0, .0052]], true, 20);
  }
  for (const x of [-.015, .015]) for (const y of [.059, .149]) {
    axial(part, silver, x, y, back, [[.0019, .0026], [.0015, .0031], [0, .0031]], true, 12);
  }
}

function lintonTerminals(part, get, back) {
  const brass = get('#c19b66', 'metal'), dark = get('#141515', 'rubber');
  part.box(brass, 0, .268, back - .0006, .100, .160, .0012, .0005);
  part.put(get('#fff8e8', 'lintonPlate'), new THREE.PlaneGeometry(.0985, .1585), 0, .268, back - .00125, 0, Math.PI);
  for (const x of [-.015, .015]) {
    const collar = get(x < 0 ? '#853c32' : '#222323', 'satin');
    axial(part, dark, x, .071, back, [[.009, 0], [.009, .002], [.007, .003]], true, 32);
    axial(part, brass, x, .071, back, [[.006, .002], [.006, .018], [.008, .019], [.008, .027],
      [.0073, .030], [.003, .030], [.0022, .029], [.0022, .019]], true, 32);
    axial(part, collar, x, .071, back, [[.0081, .020], [.0082, .021], [.0082, .025], [.0081, .026]], true, 32);
    axial(part, dark, x, .071, back, [[.0023, .019], [0, .019]], true, 20);
  }
}

function cabinetBody(part, { w, d, h, cabinet, color, get }, openings, portX, portY, portScale) {
  const front = d / 2, back = front - cabinet[1] / 1000, face = front - .020;
  const wood = get(color, 'walnutVeneer');
  part.put(wood, walnutCase(w, h, back, front), 0, 0, 0);
  portedBack(part, get, wood, w, h, back, portX, portY, portScale);
  part.put(get('#282928', 'speakerFelt'), panel(outline(w - .028, h - .028, .014, .002), .008, openings), 0, 0, face - .008);
  return { face, back };
}

function grillePins(part, get, face, offset, heights) {
  for (const x of [-offset, offset]) for (const y of heights) {
    axial(part, get('#635f53', 'metal'), x, y, face, [[0, 0], [.0036, 0], [.0034, .0026],
      [.0026, .0041], [.0015, .0046], [0, .0046]], false, 20);
  }
}

function withGrille(part, { w, d, h, get }, inset, cloth, badgeX, badgeY, openings) {
  const front = d / 2;
  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2));
  const root = part.finish(bounds);
  const cover = furnitureParts();
  const edge = () => outline(w - 2 * inset, h - 2 * (inset + .001), inset + .001, .004);
  if (openings) {
    cover.put(get('#222321', 'rubber'), panel(edge(), .005, openings), 0, 0, front - .0066);
    cover.put(cloth, new THREE.ShapeGeometry(edge()), 0, 0, front - .0015);
  } else cover.put(cloth, panel(edge(), .003), 0, 0, front - .0045);
  const badgeZ = front - .0013;
  cover.box(get('#c8a151', 'metal'), badgeX, badgeY, badgeZ, .033, .0215, .001, .00045);
  cover.put(badgeMaterial(get), new THREE.PlaneGeometry(.0317, .0197), badgeX, badgeY, badgeZ + .00055);
  const grille = cover.finish(bounds);
  grille.name = 'Grille';
  root.add(grille);
  return root;
}

export function denton85(part, options) {
  const { get } = options, bassY = .116, trebleY = .265;
  const { face, back } = cabinetBody(part, options, [[0, bassY, .078], [tweeterX, trebleY, .036]], .046, .270, 1);
  coneDriver(part, get, face, bassY, .089, 1, get('#525453', 'wovenKevlar'));
  tweeter(part, get, face, trebleY);
  dentonTerminals(part, get, back);
  grillePins(part, get, face, .084, [.037, .305]);
  return withGrille(part, options, .008, get('#3c3c39', 'speakerCloth'), -.079, .293);
}

function standShelf(width, depth, post, thickness) {
  const x = width / 2 - .009, z = depth / 2 - .012;
  const innerX = width / 2 - post - .002, innerZ = depth / 2 - post - .002;
  // 네 귀퉁이를 파서 기둥 사이로 월넛 판재가 들어가도록 한다.
  const corners = [[-innerX, -z], [innerX, -z], [innerX, -innerZ], [x, -innerZ], [x, innerZ],
    [innerX, innerZ], [innerX, z], [-innerX, z], [-innerX, innerZ], [-x, innerZ], [-x, -innerZ], [-innerX, -innerZ]];
  const shape = new THREE.Shape(corners.map(([u, v]) => new THREE.Vector2(u, v)));
  const board = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const { position, normal, uv } = board.attributes;
  for (let i = 0; i < position.count; i++) {
    const along = Math.abs(normal.getX(i)) > .9 ? position.getZ(i) / depth : position.getX(i) / width;
    const across = Math.abs(normal.getY(i)) > .9 ? position.getZ(i) / depth + .5 : .4 + position.getY(i) * 3;
    uv.setXY(i, .05 + .9 * across, .06 + .88 * (along + .5));
  }
  return board;
}

function lintonStand({ w, d, stand, color, get }) {
  const [width, depth, height] = stand.size.map(mm => mm / 1000);
  const part = furnitureParts(), steel = get('#282728', 'powderCoat'), walnut = get(color, 'walnutVeneer');
  const brass = get('#aa9169', 'metal'), rubber = get('#1b1c1c', 'rubber');
  const centerZ = (d - depth) / 2, post = .038, plate = .0035, timber = .033;
  const bottom = .029, top = height - .006 - plate;
  for (const y of [bottom, top]) part.box(steel, 0, y + plate / 2, centerZ, width, plate, depth, .001);
  for (const y of [bottom + plate, top - timber]) part.put(walnut, standShelf(width, depth, post, timber), 0, y, centerZ);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const cx = x * ((width - post) / 2 - .001), cz = centerZ + z * ((depth - post) / 2 - .001);
    part.box(steel, cx, (bottom + plate + top) / 2, cz, post, top - bottom - plate, post, .0018);
    part.put(brass, turnedProfile([[.0003, 0], [.0117, .020], [.0117, .0215], [.006, .022], [.006, bottom]], 36), cx, 0, cz);
    part.put(brass, turnedProfile([[.006, .022], [.014, .023], [.014, .0275], [.012, bottom]], 6), cx, 0, cz);
    part.put(rubber, turnedProfile([[.007, 0], [.0068, .002], [.0053, .0046], [.0033, .006], [0, .006]], 32), cx, top + plate, cz);
  }
  const badgeY = bottom + plate + timber / 2, badgeZ = centerZ + depth / 2 - .012;
  part.box(brass, 0, badgeY, badgeZ + .0005, .032, .020, .001, .0004);
  part.put(badgeMaterial(get), new THREE.PlaneGeometry(.031, .019), 0, badgeY, badgeZ + .00105);
  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, height, d / 2));
  const root = part.finish(bounds);
  root.name = 'Stand';
  return root;
}

export function linton85(part, options) {
  // 유닛과 포트의 중심 위치는 월넛 모델의 정면·후면 사진을 외곽 치수에 맞춰 환산했다(m).
  const { get } = options, bassY = .147, midY = .346, trebleY = .487;
  const body = { ...options, h: options.cabinet[2] / 1000 };
  const openings = [[0, bassY, .088], [0, midY, .061], [tweeterX, trebleY, .036]];
  const { face, back } = cabinetBody(part, body, openings, .075, .147, 1.8);
  const cone = get('#4b4c49', 'matteKevlar');
  coneDriver(part, get, face, bassY, .111, 1.14, cone, true);
  coneDriver(part, get, face, midY, .077, .78, cone);
  tweeter(part, get, face, trebleY);
  lintonTerminals(part, get, back);
  grillePins(part, get, face, .109, [.040, .281, .524]);
  const grilleOpenings = [[0, bassY, .098], [0, midY, .066], [tweeterX, trebleY, .042]];
  const speaker = withGrille(part, body, .012, get('#343433', 'lintonCloth'), .102, .499, grilleOpenings);
  speaker.name = 'Speaker';
  const root = new THREE.Group();
  root.add(speaker, lintonStand(options));
  return root;
}

export function setSpeakerOptions(root, item, product) {
  root.getObjectByName('Grille').visible = item.grilleOn !== false;
  if (product.stand) {
    const stand = root.getObjectByName('Stand'), speaker = root.getObjectByName('Speaker');
    stand.visible = item.standOn === true;
    stand.scale.y = product.stand.size[2] / product.size[2];
    speaker.scale.y = product.cabinet[2] / product.size[2];
    speaker.position.y = stand.visible ? stand.scale.y : 0;
  }
}
