import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { piping, pipingAlong, upholsteredPanel } from './furnitureGeometry.js';
import { jatteboModule } from './jatteboCovers.js';

// Metres of foam fall-off from the fullest part of each panel to the sewn edges.
const padding = {
  seat: { top: .034, side: .014, front: .018, mid: 0 },
  back: { top: .012, side: .009, front: .026, mid: .55 },
  arm: { top: .013, side: .014, front: .015, mid: .10 },
  base: { top: .002, side: .003, front: .004, mid: 0 },
};

function paddedForm(x, z, low, high, width, depth, kind) {
  const foam = padding[kind];
  return (p, target) => {
    const u = 2 * (p.x - x) / width, v = 2 * (p.z - z) / depth, level = (p.y - low) / (high - low);
    const y = 2 * level - 1 - foam.mid, t = y / (y > 0 ? 1 - foam.mid : 1 + foam.mid);
    const across = Math.max(0, 1 - u * u), along = Math.max(0, 1 - v * v), upright = Math.max(0, 1 - t * t);
    // Curvature in each direction continues into the long hem instead of ending at a flat rim.
    let fall = foam.top * (1 - .34 * across - .22 * along - .44 * across * along);
    let sideRoll = 1;
    if (kind === 'seat') {
      sideRoll = .48 + .52 * THREE.MathUtils.smoothstep(level, 0, .4);
      const shoulder = (v - .75) / .20;
      const leftPull = (u + .63 + .22 * (v - .75)) / .105, rightPull = (u - .61 - .32 * (v - .75)) / .13;
      fall += .004 * Math.exp(-shoulder * shoulder) * (Math.exp(-leftPull * leftPull) + .7 * Math.exp(-rightPull * rightPull));
    }
    return target.set(p.x - u * sideRoll * foam.side * (1 - along * upright),
      p.y - THREE.MathUtils.smoothstep(level, .38, 1) * fall,
      p.z - v * sideRoll * foam.front * (1 - across * upright));
  };
}

// Carry the normal through the same deformation as the cloth, including across UV seams.
function applyPadding(geometry, form) {
  const { position, normal } = geometry.attributes;
  const p = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const sample = new THREE.Vector3(), dest = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i); n.fromBufferAttribute(normal, i);
    a.set(0, 1, 0);
    if (Math.abs(n.y) > .9) a.set(1, 0, 0);
    a.cross(n).normalize(); b.crossVectors(n, a);
    form(p, dest);
    form(sample.copy(p).addScaledVector(a, .00004), a).sub(dest);
    form(sample.copy(p).addScaledVector(b, .00004), b).sub(dest);
    n.crossVectors(a, b).normalize();
    position.setXYZ(i, dest.x, dest.y, dest.z); normal.setXYZ(i, n.x, n.y, n.z);
  }
  return geometry;
}

// The chaise cushion is one piece. Its rear-left corner wraps around the short arm.
function chaiseContour({ left, right, rear, front, armX, armEnd }, inset, radius) {
  const corners = [
    [armX + inset, rear + inset], [right - inset, rear + inset], [right - inset, front - inset],
    [left + inset, front - inset], [left + inset, armEnd + inset], [armX + inset, armEnd + inset],
  ];
  const arcs = [];
  for (let i = 0; i < corners.length; i++) {
    const [x, z] = corners[i], prev = corners[(i + 5) % 6], next = corners[(i + 1) % 6];
    const ix = Math.sign(x - prev[0]), iz = Math.sign(z - prev[1]);
    const ox = Math.sign(next[0] - x), oz = Math.sign(next[1] - z);
    const turn = ix * oz - iz * ox, r = Math.max(.002, radius - turn * inset);
    const cx = x + r * (ox - ix), cz = z + r * (oz - iz);
    const arc = [];
    for (let j = 0; j <= 8; j++) {
      const a = j * Math.PI / 16, dx = ix * Math.sin(a) - ox * Math.cos(a), dz = iz * Math.sin(a) - oz * Math.cos(a);
      arc.push({ x: cx + r * dx, z: cz + r * dz, nx: turn * dx, nz: turn * dz });
    }
    arcs.push(arc);
  }
  const points = [];
  // Match the sample count between rings so their straight edges can bow continuously.
  const runs = [right - armX, front - rear, right - left, front - armEnd, armX - left, armEnd - rear];
  arcs.forEach((arc, i) => {
    points.push(...arc);
    const end = arc.at(-1), next = arcs[(i + 1) % arcs.length][0], steps = Math.ceil(runs[i] / .042);
    for (let j = 1; j < steps; j++) {
      points.push({ x: THREE.MathUtils.lerp(end.x, next.x, j / steps), z: THREE.MathUtils.lerp(end.z, next.z, j / steps),
        nx: end.nx, nz: end.nz });
    }
  });
  return points;
}

function chaisePanel(box, low, high, edge, crown = 0) {
  const positions = [], normals = [], uvs = [], indices = [];
  const radius = edge + .007;
  function ring(inset, y, radial, vertical, topUV) {
    const contour = chaiseContour(box, inset, radius);
    const start = positions.length / 3;
    let distance = 0;
    for (let j = 0; j <= contour.length; j++) {
      const p = contour[j % contour.length];
      if (j) distance += Math.hypot(p.x - contour[j - 1].x, p.z - contour[j - 1].z);
      positions.push(p.x, y, p.z);
      normals.push(radial * p.nx, vertical, radial * p.nz);
      uvs.push(topUV ? p.x + .00065 * Math.sin(8 * p.z) : y, topUV ? p.z : distance);
    }
    return { start, contour };
  }
  function join(a, b) {
    for (let j = 0; j < a.contour.length; j++) {
      const low = a.start + j, high = b.start + j;
      indices.push(low, high, low + 1, low + 1, high, high + 1);
    }
  }
  function cap({ start, contour }, top) {
    const triangles = THREE.ShapeUtils.triangulateShape(contour.map(p => new THREE.Vector2(p.x, p.z)), []);
    const midpoints = new Map();
    const length = (a, b) => Math.hypot(positions[a * 3] - positions[b * 3], positions[a * 3 + 2] - positions[b * 3 + 2]);
    function triangle(a, b, c) {
      const ab = length(a, b), bc = length(b, c), ca = length(c, a);
      if (!top || Math.max(ab, bc, ca) <= .105) { indices.push(a, b, c); return; }
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
      else if (ca > ab) [a, b, c] = [c, a, b];
      const key = Math.min(a, b) + '/' + Math.max(a, b);
      if (!midpoints.has(key)) {
        midpoints.set(key, positions.length / 3);
        const x = (positions[3 * a] + positions[3 * b]) / 2, z = (positions[3 * a + 2] + positions[3 * b + 2]) / 2;
        positions.push(x, positions[3 * a + 1], z); normals.push(0, 1, 0);
        uvs.push(x + .00065 * Math.sin(8 * z), z);
      }
      const m = midpoints.get(key);
      triangle(a, m, c); triangle(m, b, c);
    }
    for (const [a, b, c] of triangles) triangle(start + a, start + (top ? c : b), start + (top ? b : c));
  }
  const lowerEdge = crown ? .023 : edge;
  let last = ring(lowerEdge, low, 0, -1, false);
  cap(last, false);
  function band(inset, y, radial, vertical, topUV) {
    const next = ring(inset, y, radial, vertical, topUV);
    join(last, next);
    last = next;
  }
  for (const upper of [false, true]) {
    const roll = upper ? edge : lowerEdge;
    for (let step = upper ? 0 : 1; step <= 6; step++) {
      const angle = (step / 6 - (upper ? 0 : 1)) * Math.PI / 2;
      const radial = Math.cos(angle), vertical = Math.sin(angle), inset = roll * (1 - radial);
      const y = (upper ? high - crown - edge : low + roll) + roll * vertical;
      band(inset, y, radial, vertical, upper && step > 3);
      if (upper && step === 3) last = ring(inset, y, radial, vertical, true);
    }
  }
  if (crown) {
    band(edge + .065, high - crown * .38, .05, Math.sqrt(1 - .05 ** 2), true);
    band(edge + .145, high, 0, 1, true);
  }
  cap(last, true);
  const mesh = new THREE.BufferGeometry();
  for (const [name, values, size] of [['position', positions, 3], ['normal', normals, 3], ['uv', uvs, 2]]) {
    mesh.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  }
  mesh.setIndex(indices);
  return mesh;
}

function seamColor(color) {
  return new THREE.Color(color).multiplyScalar(.79).getHex();
}

export function setJatteboCover(root, cover, get) {
  if (root.userData.coverId === cover.id) return;
  root.getObjectByName('Upholstery').material = get(cover.color, cover.textile);
  root.getObjectByName('Cover_seams').material = get(seamColor(cover.color), 'upholsteryThread');
  root.userData.coverId = cover.id;
}

export function jattebo(part, { w, d, h, product: { cover }, get }) {
  const arm = jatteboModule.armWidth / 1000, seat = jatteboModule.seatWidth / 1000;
  const standard = jatteboModule.standardDepth / 1000, rear = -d / 2, standardFront = rear + standard;
  const seatDepth = jatteboModule.seatDepth / 1000, seatHeight = jatteboModule.seatHeight / 1000;
  const backDepth = standard - seatDepth, backZ = rear + backDepth / 2, seatZ = standardFront - seatDepth / 2;
  const left = -w / 2, armX = left + arm / 2, armZ = rear + standard / 2, rightX = seat / 2;
  const bottom = .018, split = .219, panels = [], seams = [];
  function panel(kind, x, z, low, high, width, depth, edge, crown = 0) {
    const span = high - low - crown;
    const form = paddedForm(x, z, low, high, width, depth, kind);
    const cloth = upholsteredPanel(width, span, depth, edge, crown, kind === 'seat' || kind === 'base', kind === 'seat' ? .023 : edge);
    panels.push(applyPadding(cloth.translate(x, low + span / 2, z), form));
    return form;
  }
  const glide = get('#302d27', 'rubber');
  const armForm = panel('arm', armX, armZ, bottom, h, arm, standard, .043, .006);
  for (const end of [-1, 1]) {
    const hem = piping(arm - .023, h - bottom - .029, .0315, .00115, .035)
      .rotateX(Math.PI / 2).translate(armX, (h + bottom - .006) / 2, armZ + end * (standard / 2 - .014));
    seams.push(applyPadding(hem, armForm));
  }
  for (const [x, width] of [[(left + arm) / 2, seat - arm], [rightX, seat]]) {
    const backForm = panel('back', x, backZ, bottom, h, width - .003, backDepth - .002, .045, .007);
    for (const end of [-1, 1]) {
      const hem = piping(backDepth - .025, h - bottom - .030, .0335, .0011, .035)
        .rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(x + end * (width / 2 - .0165), (h + bottom - .007) / 2, backZ);
      seams.push(applyPadding(hem, backForm));
    }
  }
  const seatEdge = .052, seatCrown = .012, hemAngle = .74;
  const hemInset = seatEdge * (1 - Math.cos(hemAngle)), hemY = seatHeight - seatCrown - seatEdge * (1 - Math.sin(hemAngle));
  panel('base', rightX, seatZ - .003, bottom, split - .002, seat - .005, seatDepth - .008, .018);
  const seatForm = panel('seat', rightX, seatZ, split + .001, seatHeight, seat - .006, seatDepth - .002, seatEdge, seatCrown);
  const seatHem = piping(seat - .006 - 2 * hemInset, seatDepth - .002 - 2 * hemInset, seatEdge - hemInset, .0012, .032);
  seams.push(applyPadding(seatHem.translate(rightX, hemY, seatZ), seatForm));

  const chaise = { left, right: -.003, rear: rear + backDepth + .001, front: d / 2, armX: left + arm + .002, armEnd: standardFront + .002 };
  const centerX = (chaise.left + chaise.right) / 2, centerZ = (chaise.rear + chaise.front) / 2;
  const width = chaise.right - chaise.left, depth = chaise.front - chaise.rear;
  const storage = paddedForm(centerX, centerZ, bottom, split - .002, width, depth, 'base');
  const chaiseForm = paddedForm(centerX, centerZ, split + .001, seatHeight, width, depth, 'seat');
  panels.push(applyPadding(chaisePanel({ ...chaise, front: chaise.front - .004 }, bottom, split - .002, .019), storage));
  panels.push(applyPadding(chaisePanel(chaise, split + .001, seatHeight, seatEdge, seatCrown), chaiseForm));
  const hem = chaiseContour(chaise, hemInset, seatEdge + .007).map(p => [p.x, p.z]);
  seams.push(applyPadding(pipingAlong(hem, .0012).translate(0, hemY, 0), chaiseForm));
  for (const [x, front] of [[left + .061, d / 2], [-.065, d / 2], [.065, standardFront], [w / 2 - .061, standardFront]]) {
    for (const z of [rear + .065, front - .065]) part.put(glide, new THREE.CylinderGeometry(.030, .025, bottom, 24), x, bottom / 2, z);
  }
  const body = new THREE.Mesh(mergeGeometries(panels), get(cover.color, cover.textile));
  body.name = 'Upholstery';
  const stitching = new THREE.Mesh(mergeGeometries(seams), get(seamColor(cover.color), 'upholsteryThread'));
  stitching.name = 'Cover_seams';
  part.addMesh(body);
  part.addMesh(stitching);
}
