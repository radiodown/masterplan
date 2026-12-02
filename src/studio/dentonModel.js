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
  for (let side = 0; side < 8; side++) {
    const next = (side + 1) % 8, horizontal = side === 0 || side === 4;
    for (let row = 0; row < rings.length - 1; row++) {
      const first = positions.length / 3;
      for (const [level, corner] of [[row, side], [row, next], [row + 1, next], [row + 1, side]]) {
        const [x, y, z] = rings[level][corner];
        positions.push(x, y, z);
        const across = z - back + profile[level][0], along = horizontal ? x + w / 2 : y;
        uv.push(.035 + across * 2.9 + .008 * side, .045 + along * 2.5 + .013 * side);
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

function axial(part, mat, x, y, z, section, rear = false, segments = 64) {
  part.put(mat, turnedProfile(section, segments), x, y, z, rear ? -Math.PI / 2 : Math.PI / 2);
}

function woofer(part, get, face) {
  const y = .116, frame = get('#292a29', 'satin'), surround = get('#242525', 'rubber');
  axial(part, frame, 0, y, face, [[.077, -.002], [.087, -.002], [.089, 0], [.0885, .0026],
    [.086, .0038], [.078, .0038], [.076, .002]]);
  axial(part, surround, 0, y, face, [[.080, .0025], [.078, .004], [.076, .0078],
    [.073, .0097], [.070, .010], [.067, .0082], [.064, .0033], [.0615, .002]]);
  axial(part, get('#525453', 'wovenKevlar'), 0, y, face, [[.064, .0028], [.061, .0014],
    [.052, -.004], [.038, -.012], [.025, -.017], [0, -.018]]);
  axial(part, get('#252626', 'fabric'), 0, y, face, [[.029, -.014], [.027, -.009], [.022, -.002],
    [.015, .003], [.008, .0057], [0, .0065]]);
  for (let i = 0; i < 6; i++) {
    const x = .083 * Math.sin(i * Math.PI / 3), sy = y + .083 * Math.cos(i * Math.PI / 3);
    axial(part, get('#202120', 'metal'), x, sy, face + .0038,
      [[0, 0], [.0035, 0], [.0036, .0008], [.0028, .0014], [0, .0014]], false, 20);
    axial(part, get('#111211', 'rubber'), x, sy, face + .0053, [[.0015, 0], [0, 0]], false, 6);
  }
}

const badgeMaterial = get => get('#fff8e7', 'wharfedaleBadge');

function tweeter(part, get, face) {
  const x = -.014, y = .265, dark = get('#222322', 'satin');
  part.put(dark, panel(outline(.123, .095, y - .0475, .0055), .002, [[x, y, .036]]), 0, 0, face);
  axial(part, dark, x, y, face + .002, [[.037, 0], [.036, .0015], [.030, -.002],
    [.016, -.006], [.012, -.005], [0, -.005]]);
  axial(part, get('#343633', 'fabric'), x, y, face, [[.0125, -.002], [.0115, .002],
    [.008, .006], [.004, .0082], [0, .0088]]);
  axial(part, get('#30312e', 'tweeterMesh'), x, y, face + .002, [[.037, 0], [.0365, .0015],
    [.033, .0053], [.026, .0087], [.017, .011], [.008, .0123], [0, .0126]]);
  part.put(badgeMaterial(get), new THREE.PlaneGeometry(.030, .018), .042, y, face + .0022);
}

function rearPanel(part, get, wood, w, h, back) {
  const ports = [-.046, .046].map(x => [x, .270, .0214]);
  const board = panel(outline(w - .0006, h - .0006, .0003, .0028), .007, ports);
  const coords = board.attributes.position, uv = board.attributes.uv;
  for (let i = 0; i < coords.count; i++) uv.setXY(i, .10 + (coords.getX(i) + w / 2) * 3.2, .05 + coords.getY(i) * 2.6);
  part.put(wood, board, 0, 0, back);
  const rubber = get('#1c1d1c', 'rubber'), port = get('#262725', 'satin');
  for (const [x, y] of ports) {
    axial(part, port, x, y, back, [[.0208, -.0015], [.0224, -.0004], [.0224, .0010],
      [.021, .0015], [.0196, .0003], [.0187, -.0012]], true);
    axial(part, get('#0c0d0c', 'portLining'), x, y, back, [[.0189, -.0011], [.0176, -.0035],
      [.0161, -.010], [.0161, -.061], [0, -.061]], true);
  }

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

export function denton85(part, { w, d, h, cabinet, color, get }) {
  const front = d / 2, back = front - cabinet[1] / 1000, face = front - .020;
  const wood = get(color, 'walnutVeneer');
  part.put(wood, walnutCase(w, h, back, front), 0, 0, 0);
  rearPanel(part, get, wood, w, h, back);
  part.put(get('#282928', 'speakerFelt'), panel(outline(w - .028, h - .028, .014, .002), .008,
    [[0, .116, .078], [-.014, .265, .036]]), 0, 0, face - .008);
  woofer(part, get, face);
  tweeter(part, get, face);
  for (const x of [-.084, .084]) for (const y of [.037, .305]) {
    axial(part, get('#635f53', 'metal'), x, y, face, [[0, 0], [.0036, 0], [.0034, .0026],
      [.0026, .0041], [.0015, .0046], [0, .0046]], false, 20);
  }
  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2));
  const root = part.finish(bounds);
  const cover = furnitureParts(), cloth = get('#3c3c39', 'speakerCloth');
  cover.put(cloth, panel(outline(w - .016, h - .018, .009, .004), .003),
    0, 0, front - .0045);
  const badgeZ = front - .0013;
  cover.box(get('#c8a151', 'metal'), -.079, .293, badgeZ, .033, .0215, .001, .00045);
  cover.put(badgeMaterial(get), new THREE.PlaneGeometry(.0317, .0197), -.079, .293, badgeZ + .00055);
  const grille = cover.finish(bounds);
  grille.name = 'Grille';
  root.add(grille);
  return root;
}

export function setSpeakerGrille(root, item) {
  root.getObjectByName('Grille').visible = item.grilleOn !== false;
}
