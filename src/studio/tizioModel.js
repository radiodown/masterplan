import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { turnedProfile } from './furnitureGeometry.js';

const mm = .001, tau = Math.PI * 2;

function outline(points) {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

// Flat aluminium parts are cut in side elevation and extruded across the width of the lamp.
function plate(shape, thickness, bevel = 0) {
  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 2, curveSegments: 8,
  }).translate(0, 0, bevel - thickness / 2);
}

function link(from, to, width, thickness) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy), r = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(0, -r); shape.lineTo(length, -r);
  shape.absarc(length, 0, r, -Math.PI / 2, Math.PI / 2);
  shape.lineTo(0, r); shape.absarc(0, 0, r, Math.PI / 2, 1.5 * Math.PI);
  return plate(shape, thickness, .24).rotateZ(Math.atan2(dy, dx)).translate(...from, 0);
}

function counterweight(radius, radialThickness, height, breadth, direction, upper) {
  const bevel = .55, outer = radius - bevel;
  const half = Math.asin((height - 2 * bevel) / (2 * outer)), start = direction - half, end = direction + half;
  // Sample the leftmost tip exactly. It sets the published length of the horizontal assembly.
  const middle = upper ? Math.PI : direction, angles = [];
  for (let i = 0; i <= 20; i++) angles.push(i <= 10 ? start + (middle - start) * i / 10 : middle + (end - middle) * (i - 10) / 10);
  const arc = (angle, r) => [r * Math.cos(angle), r * Math.sin(angle)];
  const section = [...angles.map(a => arc(a, outer)), ...angles.reverse().map(a => arc(a, radius - radialThickness + bevel))];
  return plate(outline(section), breadth, bevel);
}

function transformer(put, materials, x, r, h) {
  const { base, black, red, rubber } = materials, lo = h * .16, hi = h * .32;
  function shell(material, profile) { put(material, turnedProfile(profile, 96), x, 0, 0); }
  shell(rubber, [[0, 0], [r * .86, 0], [r * .89, 1.4], [r * .89, 2.8], [0, 2.8]]);
  shell(black, [[0, 2.4], [r - 1, 2.4], [r - .3, 3.3], [r - .3, 5.8], [r - 1.3, 6.4], [0, 6.4]]);
  shell(base, [[r - 1.3, 6.55], [r - .55, 6.55], [r, 7.2], [r, lo], [r - 1.8, lo]]);
  shell(base, [[r - 1.8, hi], [r, hi], [r, h - 2.4], [r - .35, h - 1.1], [r - 1.35, h - .55],
    [r - 2.4, h - .55], [r - 2.8, h - 1.15]]);
  shell(black, [[r - 1.6, lo - 1], [r - 1.6, hi + 1]]);
  const slots = [];
  for (const centre of [Math.PI / 2, 1.5 * Math.PI]) {
    for (let i = -6; i <= 6; i++) slots.push(centre + i * .121);
  }
  let last = 0;
  for (const next of [...slots, tau + .023]) {
    const stop = next - .023, sweep = stop - last;
    const wall = new THREE.CylinderGeometry(r, r, hi - lo, Math.max(2, Math.ceil(sweep * 15)), 1, true, last, sweep);
    put(base, wall, x, (lo + hi) / 2, 0);
    last = next + .023;
  }
  shell(base, [[r - 2.8, h - 1.3], [r - 2.6, h - .72], [r - 3.5, h - .25], [r * .65, h], [0, h]]);
  const sx = x + r * .75, sw = r * .30;
  put(black, new RoundedBoxGeometry(sw + 2, 3.3, sw * .71 + 2, 2, 1.35), sx, h - .25, r * .14);
  put(red, new RoundedBoxGeometry(sw, 4, sw * .71, 2, 1.25).rotateZ(-.16), sx, h + .7, r * .14);
  // The cord entry is on the back of the rotating transformer.
  put(rubber, turnedProfile([[4.5, 0], [4.2, 2.1], [3.2, 4.8], [2.4, 5.6], [0, 5.6]], 24).rotateZ(Math.PI / 2),
    x - r + 1.6, 9.6, 0);
}

function reflector(length, width, height) {
  const geo = new THREE.BufferGeometry(), vertices = [], indices = [];
  const rows = 12, cols = 16;
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const u = 2 * col / cols - 1, v = 2 * row / rows - 1;
      const y = height * (-.305 + .42 * (1 - u * u) * (1 - v * v));
      vertices.push((.19 + .29 * u) * length, y, .449 * width * v);
      if (row < rows && col < cols) {
        const a = row * (cols + 1) + col, b = a + cols + 1;
        indices.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function lampHead(put, materials, pose) {
  const { shade, black, alloy, red, bulb, lens } = materials;
  const { headX: x, headY: y, head: [l, w, h] } = pose;
  const profile = points => outline(points.map(([u, v]) => [u * l, v * h]));
  const hood = profile([[-.38, .49], [-.35, .49], [-.222, .188], [.423, .188], [.62, -.318],
    [.602, -.34], [.41, .145], [-.232, .145], [-.38, .445]]);
  put(shade, plate(hood, w), x, y, 0);
  const cheek = profile([[-.225, .15], [.417, .15], [.608, -.325], [.03, -.325], [-.165, -.23], [-.225, -.015]]);
  for (const side of [-1, 1]) put(shade, plate(cheek, 1.25), x, y, side * (w / 2 - .63));
  put(black, new RoundedBoxGeometry(l * .19, h * .29, w - 3, 1, 1), x - .1 * l, y - .045 * h, 0);
  put(alloy, reflector(l, w, h), x, y, 0);
  const ceramic = new THREE.CylinderGeometry(4.75, 4.75, l * .11, 24).rotateZ(-Math.PI / 2);
  put(materials.socket, ceramic, x - .015 * l, y - .11 * h, 0);
  put(lens, new THREE.SphereGeometry(1, 32, 16).scale(.14 * l, .095 * h, .098 * w), x + .139 * l, y - .118 * h, 0);
  for (const z of [-1.3, 1.3]) {
    put(alloy, new THREE.CylinderGeometry(.42, .42, l * .131, 12).rotateZ(-Math.PI / 2),
      x + .096 * l, y - .118 * h, z);
  }
  put(bulb, new THREE.SphereGeometry(1, 28, 16).scale(.083 * l, .046 * h, .051 * w), x + .155 * l, y - .118 * h, 0);
  put(lens, new THREE.BoxGeometry(.59 * l, .75, .90 * w), x + .19 * l, y - .326 * h, 0);
  // The insulated tip lets the user aim the hot reflector without touching its housing.
  const start = new THREE.Vector3(x - .085 * l, y - .22 * h, w * .33);
  const tip = new THREE.Vector3(x + .49 * l, y - 1.68 * h, w * .33);
  const axis = tip.clone().sub(start), wire = new THREE.CylinderGeometry(.75, .75, axis.length(), 12);
  wire.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
  const mid = start.lerp(tip, .5);
  put(alloy, wire, mid.x, mid.y, mid.z);
  put(red, new THREE.SphereGeometry(1.8, 18, 12), tip.x, tip.y, tip.z);
  const screw = turnedProfile([[1.9, 0], [1.8, .35], [1.36, .54], [0, .54]], 20);
  put(alloy, screw.rotateZ(-.39), x + .503 * l, y - .017 * h, 0);
}

export function tizio(part, get, color, product) {
  const [width, diameter] = product.size, { baseOffsetX: x, pose } = product;
  const { baseHeight, pivotHeight, elbowX, elbowY, headX, headY } = pose;
  const materials = {
    arms: get(color, 'powderCoat'), base: get('#202124', 'satin'), shade: get('#2b2c2e', 'satin'),
    weight: get('#363739', 'powderCoat'), black: get('#18191b', 'satin'), rubber: get('#171719', 'rubber'),
    red: get('#b62928', 'lacquer'), alloy: get('#bcbcb9', 'metal'), socket: get('#e2dbcd', 'satin'),
    bulb: get('#ffe1ab', 'diffuser'), lens: get('#e7ece9', 'opticalGlass'),
  };
  function put(mat, shape, px = 0, py = 0, pz = 0) {
    part.put(mat, shape.scale(mm, mm, mm), px * mm, py * mm, pz * mm);
  }
  transformer(put, materials, x, diameter / 2, baseHeight);
  const pivot = [x, pivotHeight], elbow = [elbowX, elbowY], hinge = [headX, headY];
  const lowerAngle = Math.atan2(pivotHeight - elbowY, x - elbowX);
  const upperAngle = Math.PI + Math.atan2(headY - elbowY, headX - elbowX);
  const lowerR = width * .211, upperR = width / 2 + elbowX;
  const along = ([cx, cy], angle, length) => [cx + length * Math.cos(angle), cy + length * Math.sin(angle)];
  const lowerPin = along(pivot, lowerAngle, lowerR - diameter * .16);
  const upperPin = along(elbow, upperAngle, upperR - diameter * .13);
  const d = diameter, baseZ = .477 * d, lowerZ = .403 * d, upperZ = .335 * d;
  const { arms, black, weight, red, alloy } = materials;
  function axle(mat, centre, profile, z, side = 1) {
    put(mat, turnedProfile(profile, 36).rotateX(side * Math.PI / 2), ...centre, side * z);
  }
  for (const side of [-1, 1]) {
    put(arms, link([x, 10], pivot, .155 * d, .032 * d), 0, 0, side * baseZ);
    put(arms, link(elbow, lowerPin, .125 * d, .033 * d), 0, 0, side * lowerZ);
    put(arms, link(upperPin, hinge, .103 * d, .029 * d), 0, 0, side * upperZ);
    for (const [centre, gap, face] of [[pivot, lowerZ, .491 * d], [elbow, upperZ, .423 * d]]) {
      axle(alloy, centre, [[1.45, 0], [1.45, gap - 9]], 0, side);
      axle(red, centre, [[1.5, 0], [2.2, 2], [.047 * d, 9], [.053 * d, 10.8], [.053 * d, 12.8], [0, 12.8]], gap - 12.8, side);
      axle(black, centre, [[.052 * d, -1.4], [.056 * d, -.45], [.05 * d, .35], [.027 * d, .7], [0, .7]], face, side);
    }
    axle(black, hinge, [[5, -1], [5.4, .8], [4.6, 1.7], [2.1, 2.2], [0, 2.2]], upperZ + .012 * d, side);
    for (const cy of [baseHeight * .24, baseHeight * .53, baseHeight * .83]) {
      axle(black, [x, cy], [[1.55, 0], [1.68, .32], [1.2, .57], [0, .57]], d / 2 - .75, side);
    }
  }
  for (const [centre, pin, angle, radius, depth, span, breadth, upper] of [
    [pivot, lowerPin, lowerAngle, lowerR, d * .164, d * .86, d * .822, false],
    [elbow, upperPin, upperAngle, upperR, d * .086, d * .68, d * .688, true],
  ]) {
    put(weight, counterweight(radius, depth, span, breadth, angle, upper), ...centre, 0);
    const bracket = new RoundedBoxGeometry(d * .19, d * .135, breadth * .90, 1, .68).rotateZ(angle);
    put(black, bracket, ...pin, 0);
    for (const side of [-1, 1]) axle(black, pin, [[3.4, -1], [3.5, .45], [2.8, .85], [0, .85]], breadth / 2 + .3, side);
  }
  lampHead(put, materials, pose);
}
