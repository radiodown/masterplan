import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { furnitureParts, turnedProfile } from './furnitureGeometry.js';
import { products } from './productCatalog.js';

// The overall wood-version dimensions come from LEAK. Control centres and recesses are scaled from its photographs.
const product = products.LEKIASTR130WLN, mm = .001;

function roundRect(path, x, y, width, height, radius) {
  const l = x - width / 2, r = x + width / 2, b = y - height / 2, t = y + height / 2;
  path.moveTo(l + radius, b);
  path.lineTo(r - radius, b); path.absarc(r - radius, b + radius, radius, -Math.PI / 2, 0);
  path.lineTo(r, t - radius); path.absarc(r - radius, t - radius, radius, 0, Math.PI / 2);
  path.lineTo(l + radius, t); path.absarc(l + radius, t - radius, radius, Math.PI / 2, Math.PI);
  path.lineTo(l, b + radius); path.absarc(l + radius, b + radius, radius, Math.PI, 1.5 * Math.PI);
  path.closePath();
  return path;
}

function pocket(shape, x, y, w, h, r) {
  shape.holes.push(roundRect(new THREE.Path(), x, y, w, h, r));
}
function bore(shape, x, y, r) {
  const hole = new THREE.Path();
  hole.absarc(x, y, r, 0, 2 * Math.PI);
  shape.holes.push(hole);
}
function extrude(shape, depth) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
}
function plate(shape, width, bottom, height) {
  const geo = new THREE.ShapeGeometry(shape, 10);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, .5 + position.getX(i) / width, (position.getY(i) - bottom) / height);
  return geo;
}

function cabinet(part, get, color, { width, top, bottom, back, front }) {
  const walnut = get(color, 'walnutVeneer');
  // The mitred sleeve wraps around both ends. Its top is cut separately for the inset grille.
  const sections = [[10, back + 2], [9, back], [.8, back], [0, back + .8], [0, front - .8],
    [.8, front], [3.5, front], [12.55, front - 5.7], [12.55, front - 9]];
  const point = (inset, z, corner) => [
    (corner === 0 || corner === 3 ? -1 : 1) * (width / 2 - inset),
    corner < 2 ? bottom + inset : top - inset, z,
  ];
  const pos = [], uvs = [];
  for (let n = 1; n < sections.length; n++) {
    const [ia, za] = sections[n - 1], [ib, zb] = sections[n];
    for (let side = 0; side < 4; side++) {
      if (n === 4 && side === 2) continue;
      const other = (side + 1) % 4;
      for (const [inset, z, corner] of [[ia, za, side], [ia, za, other], [ib, zb, other], [ia, za, side], [ib, zb, other], [ib, zb, side]]) {
        const xyz = point(inset, z, corner);
        pos.push(...xyz);
        const along = side % 2 ? (xyz[1] - bottom) / (top - bottom) : .5 + xyz[0] / width;
        const across = (z - back + (z > 0 ? -1 : 1) * inset) / (front - back);
        uvs.push(.07 + .86 * across, .05 + .90 * along);
      }
    }
  }
  const sleeve = new THREE.BufferGeometry();
  sleeve.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sleeve.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sleeve.computeVertexNormals();
  part.put(walnut, sleeve.scale(mm, mm, mm), 0, 0, 0);
  const deck = new THREE.Shape();
  deck.moveTo(-width / 2, -front + .8); deck.lineTo(width / 2, -front + .8);
  deck.lineTo(width / 2, -back - .8); deck.lineTo(-width / 2, -back - .8); deck.closePath();
  const vent = product.vent;
  pocket(deck, 0, -vent.z, vent.width, vent.depth, 4);
  const board = new THREE.ShapeGeometry(deck, 6).rotateX(-Math.PI / 2);
  const { position, uv } = board.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .07 + .86 * (position.getZ(i) - back) / (front - back), .05 + .90 * (.5 + position.getX(i) / width));
  }
  part.put(walnut, board.scale(mm, mm, mm), 0, top * mm, 0);
  const underbody = get('#222024', 'powderCoat');
  part.box(underbody, 0, (bottom + 55) * mm, 0, .302, .108, .219, .0015);
  const ventLip = roundRect(new THREE.Shape(), 0, 0, vent.width + 2, vent.depth + 2, 5);
  pocket(ventLip, 0, 0, vent.width - .18, vent.depth - .18, 3.91);
  part.put(underbody, extrude(ventLip, 2.4).rotateX(-Math.PI / 2).scale(mm, mm, mm), 0, (top - 2.45) * mm, vent.z * mm);
  const feet = get('#201e20', 'rubber');
  for (const x of [-101, 101]) for (const z of [-92, 92]) {
    const foot = turnedProfile([[0, 0], [17.1, 0], [18.6, .8], [19, 2.3], [19, bottom - 1], [18, bottom], [0, bottom]], 36);
    part.put(feet, foot.scale(mm, mm, mm), x * mm, 0, z * mm);
  }
}

function ventilation(part, get, top) {
  const v = product.vent, cutout = roundRect(new THREE.Shape(), 0, 0, v.width, v.depth, 4);
  for (let row = 0; row < v.rows; row++) {
    for (let col = 0; col < v.columns; col++) {
      pocket(cutout, (col - (v.columns - 1) / 2) * v.columnPitch, (row - (v.rows - 1) / 2) * v.rowPitch,
        v.slotWidth, v.slotDepth, v.slotDepth / 2 - .02);
    }
  }
  const grille = extrude(cutout, 1.05).rotateX(-Math.PI / 2).scale(mm, mm, mm);
  part.put(get('#343437', 'powderCoat'), grille, 0, (top - 1.35) * mm, v.z * mm);
  const mesh = new THREE.PlaneGeometry(v.width * mm, v.depth * mm).rotateX(-Math.PI / 2);
  part.put(get('#747374', 'leakVentMesh'), mesh, 0, (top - 3.5) * mm, v.z * mm);
  const silverInk = get('#a5a29f', 'satin');
  const markZ = v.z - v.depth / 2 + 6.1;
  const strokes = [[-3.6, 3, 0, -3.5], [0, -3.5, 3.6, 3], [3.6, 3, -3.6, 3], [-1.6, 1.8, 1.6, 1.8]];
  for (const x of [-1.05, 0, 1.05]) strokes.push([x, .95, x - .3, .1], [x - .3, .1, x, -.7]);
  for (const [x1, z1, x2, z2] of strokes) {
    const angle = Math.atan2(z2 - z1, x2 - x1), length = Math.hypot(x2 - x1, z2 - z1);
    const stroke = new THREE.PlaneGeometry(length * mm, .28 * mm).rotateX(-Math.PI / 2).rotateY(-angle);
    part.put(silverInk, stroke, (x1 + x2) * mm / 2, (top - .28) * mm, (markZ + (z1 + z2) / 2) * mm);
  }
}

// Viewed straight on, positive x goes right and positive depth comes out of the panel.
function faceTools(part, z, rear = false) {
  const sign = rear ? -1 : 1;
  function put(mat, geo, x = 0, y = 0, depth = 0) {
    part.put(mat, geo.scale(mm, mm, mm), x * mm * sign, y * mm, (z + sign * depth) * mm, 0, rear ? Math.PI : 0);
  }
  function lathe(mat, x, y, depth, profile, segments = 32) {
    put(mat, turnedProfile(profile, segments).rotateX(Math.PI / 2), x, y, depth);
  }
  function box(mat, x, y, depth, w, h, d, r = .3, angle = 0) {
    put(mat, new RoundedBoxGeometry(w, h, d, 1, r).rotateX(angle), x, y, depth);
  }
  function fluted(mat, x, y, depth, r, length, flutes, cut) {
    const geo = turnedProfile([[r - .65, 0], [r, .7], [r, length - .8], [r - .65, length]], flutes * 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(px, pz);
      const k = 1 - cut / r * (.5 + .5 * Math.cos(flutes * a)) ** 2;
      p.setXYZ(i, k * px, p.getY(i), k * pz);
    }
    geo.computeVertexNormals();
    put(mat, geo.rotateX(Math.PI / 2), x, y, depth);
  }
  return { put, lathe, box, fluted };
}

function frontPanel(part, get, z) {
  const f = faceTools(part, z), dark = get('#28252a', 'satin'), silver = get('#e2dfe1', 'brushedSteel');
  const bright = get('#c4c1c1', 'metal'), black = get('#161418', 'rubber');
  const seal = roundRect(new THREE.Shape(), 0, 79, 305, 112, 1);
  pocket(seal, 0, 79, 298.5, 106.5, .5);
  f.put(black, extrude(seal, .75), 0, 0, -.85);
  const fascia = roundRect(new THREE.Shape(), 0, 79, 300, 108, .65);
  bore(fascia, 70, 40, 5.25);
  f.put(get('#ffffff', 'leakFrontPanel'), plate(fascia, 300, 25, 108));
  for (const [x, r, length] of [[-103, 18.2, 13], [103, 18.2, 13], [-52, 7.05, 9.1], [15, 7.05, 9.1], [52, 7.05, 9.1]]) {
    const y = 86, large = r > 10;
    f.lathe(black, x, y, -.15, [[0, 0], [r - .9, 0], [r - .9, 1.4], [0, 1.4]]);
    f.fluted(dark, x, y, .8, r, length - 1.1, large ? 32 : 18, large ? .47 : .29);
    const lip = large ? 1.5 : .95;
    f.lathe(dark, x, y, length - .4, [[r - .72, 0], [r - .76, .28], [r - lip, .33], [r - lip - .25, 0]], large ? 80 : 44);
    f.lathe(silver, x, y, length - .65, [[r - lip - .2, 0], [r - lip, .27], [r - lip - .3, .60], [0, .65]], large ? 80 : 44);
  }
  for (const [x, y, w, h] of [[-20, 86, 13, 6.8], [129, 48.4, 13.4, 7]]) {
    f.box(black, x, y, .4, w + 1.15, h + 1.1, 1.1, 1.4);
    f.box(silver, x, y, 1.8, w, h, 2.8, 1.35);
  }
  f.lathe(get('#492e36', 'metal'), 116.7, 48.4, 0, [[1.7, 0], [1.55, .46], [0, .46]]);
  f.lathe(get('#c93948', 'lacquer'), 116.7, 48.4, .44, [[1.28, 0], [1.12, .45], [.78, .64], [0, .71]]);
  f.lathe(dark, -89.3, 40.4, 0, [[5.25, 0], [5.25, .28], [4.95, .48], [0, .48]], 44);
  f.lathe(get('#291b21', 'lacquer'), -89.3, 40.4, .47, [[4.92, 0], [4.57, .32], [3.3, .46], [0, .48]], 44);
  // The lip turns back into the 6.35 mm headphone socket.
  f.lathe(bright, 70, 40, 0, [[5.15, -.5], [5.28, .25], [4.91, .66], [4.42, .64], [4.18, .23]], 48);
  f.lathe(dark, 70, 40, 0, [[4.45, .21], [4.2, .53], [3.37, .51], [3.175, .1], [3.175, -4.6]], 48);
  f.lathe(black, 70, 40, -4.7, [[3.22, 0], [0, 0]], 40);
}

function rearPanel(part, get, z) {
  const f = faceTools(part, z, true), black = get('#201e21', 'satin'), shade = get('#131215', 'rubber');
  const red = get('#9b3136', 'satin'), gold = get('#c49b5e', 'metal'), nickel = get('#bdb9b9', 'metal');
  const seal = roundRect(new THREE.Shape(), 0, 79, 313, 119, 2);
  pocket(seal, 0, 79, 306.3, 112.5, 4.8);
  f.put(shade, extrude(seal, .8), 0, 0, -.9);
  const rear = roundRect(new THREE.Shape(), 0, 79, 308, 114, 5);
  const toslink = [[15, 62], [51, 62], [65, 62]];
  const analog = [-131, -116.5, -101, -87], triggers = [74, 61];
  for (const x of analog) for (const y of [75.7, 62]) bore(rear, x, y, 4.35);
  for (const [x, y] of [[15, 79], [33, 62]]) bore(rear, x, y, 4.35);
  for (const [x, y] of toslink) pocket(rear, x, y, 9.5, 8.1, .35);
  for (const y of triggers) bore(rear, -3.5, y, 3.55);
  pocket(rear, 81, 62, 11.5, 10.2, .8);
  pocket(rear, 94.5, 62.8, 6.8, 13.5, .45);
  pocket(rear, 119, 74, 26.6, 29.8, 3.1);
  f.put(get('#ffffff', 'leakRearPanel'), plate(rear, 308, 22, 114));
  function rca(x, y, insulator) {
    f.lathe(black, x, y, -.3, [[5.15, 0], [5.3, 1], [5, 2.05], [3.8, 2.05], [3.8, -.3]]);
    f.lathe(gold, x, y, 1.4, [[4.65, 0], [4.74, 1.65], [4.54, 2.34], [3.5, 2.35], [3.4, -1]]);
    f.lathe(insulator, x, y, 1.6, [[3.59, 1.7], [3.5, 2.18], [1.7, 2.18], [1.58, 1.9], [1.58, -2.4]]);
    f.lathe(shade, x, y, -.95, [[1.85, 0], [0, 0]]);
  }
  for (const x of analog) {
    rca(x, 75.7, get('#dedbd9', 'satin'));
    rca(x, 62, red);
  }
  rca(15, 79, get('#dd9b53', 'satin')); rca(33, 62, black);
  f.lathe(nickel, -131, 95, 0, [[4.35, 0], [4.35, .9], [2.5, 1.3], [2.5, 4.1]]);
  f.fluted(nickel, -131, 95, 2.2, 3.5, 3.6, 14, .39);
  f.lathe(nickel, -131, 95, 5.6, [[3.1, 0], [2.55, .45], [1.2, .45], [.95, 0]]);
  for (const x of [-64, -29]) {
    f.box(black, x, 104.5, 1.1, 17.6, 32.7, 2.8, 1);
    for (const [y, cap] of [[115, red], [94, black]]) {
      f.box(black, x, y, 2.7, 19.1, 12.4, 2.8, .65);
      f.lathe(shade, x, y, 2.6, [[7.5, 0], [7.6, .9], [6.3, 2.1], [5.4, 3.3]]);
      f.lathe(gold, x, y, 4, [[4.9, 0], [4.9, 3.2], [3.1, 3.2], [3.1, 0]]);
      f.fluted(cap, x, y, 5.7, 7.1, 7.85, 8, 1.05);
      f.lathe(cap, x, y, 12.9, [[6.42, 0], [5.65, .72], [4.05, 1.1], [3.25, .87], [3.25, -.25]], 32);
      f.lathe(gold, x, y, 12.65, [[3.3, 0], [3.3, .86], [2.11, .86], [2.05, .65], [2.05, -2.7]]);
      f.lathe(shade, x, y, 9.7, [[2.15, 0], [0, 0]]);
    }
  }
  for (const y of triggers) {
    f.lathe(black, -3.5, y, -.2, [[3.9, 0], [3.9, 1.15], [3.43, 1.55], [1.82, 1.55], [1.75, 1.2], [1.75, -3.2]]);
    f.lathe(shade, -3.5, y, -3.5, [[1.92, 0], [0, 0]]);
  }
  function socket(mat, x, y, w, h, openingW, openingH, depth, radius) {
    const bezel = roundRect(new THREE.Shape(), 0, 0, w, h, radius);
    pocket(bezel, 0, 0, openingW, openingH, Math.min(radius, .85));
    f.put(mat, extrude(bezel, depth), x, y, -.3);
    f.box(shade, x, y, -3.45, openingW, openingH, .7, .25);
  }
  for (const [x, y] of toslink) {
    socket(black, x, y, 10.15, 8.85, 7.05, 6.55, 1.5, .43);
    f.box(x===15 ? get('#b4b0ab', 'satin') : black, x, y, -.6, 6.45, 5.7, 1.15, .3, -.18);
  }
  const usbB = new THREE.Shape();
  usbB.moveTo(-5.2, -4.3); usbB.lineTo(5.2, -4.3); usbB.lineTo(5.2, 2.1); usbB.lineTo(3, 4.3);
  usbB.lineTo(-3, 4.3); usbB.lineTo(-5.2, 2.1); usbB.closePath();
  const usbRim = roundRect(new THREE.Shape(), 0, 0, 12.3, 10.9, .65);
  usbRim.holes.push(new THREE.Path(usbB.getPoints()));
  f.put(gold, extrude(usbRim, 1.1), 81, 62, -.4);
  f.box(shade, 81, 62, -3.1, 10.5, 8.8, .7);
  f.box(black, 81, 61.75, -1.4, 6.7, 3.4, 2.3, .4);
  socket(gold, 94.5, 62.8, 7.5, 14.3, 5.7, 12.3, 1, .45);
  f.box(black, 95.95, 62.8, -1, 1.5, 10.7, 3, .18);
  // IEC inlet with the clipped upper corners, recessed pins and fuse drawer underneath.
  const inlet = roundRect(new THREE.Shape(), 0, 0, 30.5, 33, 3.3);
  const aperture = new THREE.Path();
  aperture.moveTo(-12, 0); aperture.lineTo(12, 0); aperture.lineTo(12, 8.5); aperture.lineTo(8, 12.8);
  aperture.lineTo(-8, 12.8); aperture.lineTo(-12, 8.5); aperture.closePath();
  inlet.holes.push(aperture);
  f.put(black, extrude(inlet, 2.5), 119, 74, -.4);
  f.box(shade, 119, 80, -4, 24.2, 13.5, .8);
  for (const [dx, dy] of [[-6.2, 4], [0, 8.1], [6.2, 4]]) f.box(nickel, 119 + dx, 74 + dy, -2.2, 1.45, 3, 2, .12);
  f.box(shade, 119, 66, 2.1, 15.4, 5.2, .55, .45);
  f.box(black, 119, 65.8, 2.52, 10.5, 3.8, .7, .35);
  f.box(shade, 119, 110.6, .85, 21.3, 15.6, 2.1, 1.5);
  f.box(black, 119, 110.6, 2.1, 15.8, 11.55, 3.6, 1, .18);
  for (const [x, y] of [[-139.5, 111.6], [-139.2, 45.4], [-123.6, 69.4], [-93.2, 69.4], [-99.4, 37.3],
    [-.2, 120.6], [-.2, 37.3], [-3.4, 68], [8.8, 72.5], [40.9, 69.5], [51, 72.3], [65, 72.3], [99.7, 37.6], [139.5, 112], [139, 46]]) {
    f.lathe(nickel, x, y, 0, [[2.45, 0], [2.55, .38], [2.16, .91], [1.44, 1.22], [0, 1.28]], 16);
    for (const angle of [-.62, .95]) {
      f.put(black, new THREE.BoxGeometry(2.35, .38, .09).rotateZ(angle), x, y, 1.25);
    }
  }
}

export function leakStereo130(part, { w, d, h, color, get }) {
  const [width, depth, bodyHeight] = product.cabinet, top = product.size[2], bottom = top - bodyHeight;
  const front = product.baseOffsetZ + depth / 2, back = front - depth;
  const vent = furnitureParts(), controls = furnitureParts(), rear = furnitureParts();
  cabinet(part, get, color, {width, top, bottom, back, front});
  ventilation(vent, get, top);
  frontPanel(controls, get, front - 6);
  rearPanel(rear, get, back + 1);
  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, -d / 2), new THREE.Vector3(w / 2, h, d / 2));
  const root = new THREE.Group();
  for (const [piece, name] of [[part, 'Cabinet'], [vent, 'Ventilation'], [controls, 'Front panel'], [rear, 'Rear panel']]) {
    const group = piece.finish(bounds);
    group.name = name;
    root.add(group);
  }
  return root;
}
