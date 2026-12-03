import * as THREE from 'three';
import { furnitureParts, turnedProfile } from './furnitureGeometry.js';
import { plantLeaves } from './plantLeaves.js';

const tau = 2 * Math.PI, spiral = Math.PI * (3 - Math.sqrt(5));
const { lerp } = THREE.MathUtils;
const up = new THREE.Vector3(0, 1, 0);
const point = (x, y, z) => new THREE.Vector3(x, y, z);

function variation(seed) {
  return (min, max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (max - min) * seed / 4294967296;
  };
}

function radial(origin, angle, reach, rise) {
  return point(origin.x + reach * Math.sin(angle), origin.y + rise, origin.z + reach * Math.cos(angle));
}

// Sampling the same curve for the wood and its nodes keeps each petiole attached.
function stem(part, material, start, bend, end, footRadius, tipRadius, segments = 6, sides = 8) {
  const curve = new THREE.QuadraticBezierCurve3(start, bend, end);
  curve.arcLengthDivisions = 28;
  const length = curve.getLength();
  const geometry = new THREE.CylinderGeometry(tipRadius, footRadius, length, sides, segments);
  const rings = Array.from({ length: segments + 1 }, (_, i) => ({
    center: curve.getPointAt(i / segments),
    rotation: new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(i / segments)),
  }));
  const { position, normal } = geometry.attributes;
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const ring = rings[Math.round((position.getY(i) / length + .5) * segments)];
    v.set(position.getX(i), 0, position.getZ(i)).applyQuaternion(ring.rotation).add(ring.center);
    position.setXYZ(i, v.x, v.y, v.z);
    v.fromBufferAttribute(normal, i).applyQuaternion(ring.rotation);
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  part.put(material, geometry, 0, 0, 0);
  return curve;
}

function nodeCollar(part, material, curve, t, radius) {
  const geometry = turnedProfile([[.96, -.17], [1.085, -.05], [1.07, .07], [.96, .17]]
    .map(([r, y]) => [r * radius, y * radius]), 12);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, curve.getTangentAt(t)));
  const node = curve.getPointAt(t);
  part.put(material, geometry, node.x, node.y, node.z);
}

function furledTip(part, material, base, yaw, length, radius) {
  const geometry = turnedProfile([[.56, 0], [.94, .15], [1, .35], [.74, .60], [.34, .85], [0, 1]]
    .map(([r, y]) => [r * radius, y * length]), 12);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const t = vertices.getY(i) / length;
    vertices.setZ(i, vertices.getZ(i) * .64 + length * .23 * t ** 2);
  }
  geometry.computeVertexNormals();
  part.put(material, geometry, base.x, base.y, base.z, .15, yaw);
}

function olive(part, { w, h, get }, soil, leaves, vary) {
  const bark = get('#756a53', 'bark'), twigs = get('#797a4f', 'bark');
  const trunk = stem(part, bark, point(0, soil - .006, 0), point(-w * .089, h * .53, w * .045),
    point(w * .035, h * .75, -w * .022), .0069, .0021, 12, 12);

  function oppositePairs(shoot, count, first) {
    const phase = vary(-.65, .65);
    for (let i = 0; i < count; i++) {
      const t = lerp(first, .97, i / (count - 1)), node = shoot.getPointAt(t);
      const tangent = shoot.getTangentAt(t), across = new THREE.Vector3().crossVectors(up, tangent).normalize();
      // Successive opposite pairs turn around the twig, including toward and away from the viewer.
      across.applyAxisAngle(tangent, phase + i * 1.48);
      for (const side of [-1, 1]) {
        const facing = tangent.clone().multiplyScalar(vary(.40, .83)).addScaledVector(across, side).normalize();
        const length = w * vary(.092, .142) * (1 - .20 * t);
        leaves.blade(node, Math.atan2(facing.x, facing.z), length, length * vary(.20, .27), {
          tilt: .77 * Math.asin(facing.y) + vary(-.14, .12), bank: vary(-1.05, 1.05), arch: vary(.035, .095), young: t > .9,
        });
      }
    }
  }

  for (let i = 0; i < 7; i++) {
    const t = .42 + i * .096, angle = .54 + i * spiral + vary(-.20, .20);
    const node = trunk.getPointAt(t), reach = w * (.28 - .12 * (i / 6) ** 2) * vary(.83, 1.12);
    const rise = h * vary(.18, .25);
    const limb = stem(part, bark, node, radial(node, angle + .20, reach * .46, rise * .24),
      radial(node, angle, reach, rise), .0034 * (1 - .34 * t), .00073);
    oppositePairs(limb, 4, .51);
    for (let j = 0; j < 3; j++) {
      const fork = limb.getPointAt(.28 + j * .22);
      const yaw = angle + (j % 2 ? -1 : 1) * vary(.62, 1.35);
      const run = w * vary(.10, .19), lift = h * vary(.025, .11);
      const twig = stem(part, twigs, fork, radial(fork, yaw - .17, run * .58, lift * .29),
        radial(fork, yaw, run, lift), .00125, .00038, 4, 6);
      oppositePairs(twig, 4, .19);
    }
  }
}

function pilea(part, { w, h, get }, soil, leaves, vary) {
  const cane = get('#7d7950', 'bark'), scar = get('#94815e', 'bark'), petiole = get('#71854f');
  const trunk = stem(part, cane, point(0, soil - .006, 0), point(-.012, h * .57, .009),
    point(.012, h * .80, -.007), .0056, .0028, 9, 10);
  for (const t of [.07, .16, .26, .38, .51]) nodeCollar(part, scar, trunk, t, lerp(.0056, .0028, t));

  function fan(shoot, count, scale, offset) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), angle = offset + i * spiral + vary(-.19, .19);
      const node = shoot.getPointAt(.16 + .83 * t);
      const reach = scale * w * (.34 - .22 * t ** 2) * vary(.83, 1.12);
      const rise = scale * h * vary(.13, .19);
      const center = radial(node, angle, reach, rise);
      stem(part, petiole, node, radial(node, angle + .12, reach * .36, rise * .94),
        center, .00155 * scale, .00092 * scale, 5, 7);
      const diameter = scale * w * (.38 - .19 * t ** 2) * vary(.91, 1.10);
      leaves.coin(center, angle, diameter, -.95 + .68 * t + vary(-.19, .26), t > .82);
    }
  }
  fan(trunk, 15, 1, .82);
  const pup = stem(part, cane, point(.019, soil - .003, .010), point(.026, soil + .015, .012),
    point(.024, soil + .032, .018), .0027, .0018);
  fan(pup, 4, .44, -.42);
}

function ficus(part, { w, h, get }, soil, leaves, vary) {
  const bark = get('#716653', 'bark'), newWood = get('#72704d', 'bark');
  const scar = get('#80755e', 'bark'), petiole = get('#81714c'), stipule = get('#8c443b');
  const trunk = stem(part, bark, point(0, soil - .012, 0), point(w * .12, h * .54, -w * .07),
    point(-w * .075, h * .91, w * .035), .0175, .0044, 14, 14);
  const fork = trunk.getPointAt(.31), side = stem(part, newWood, fork,
    radial(fork, 1.98, w * .18, h * .12), point(w * .14, h * .80, -w * .09), .010, .0035, 10, 10);
  const low = trunk.getPointAt(.22), lower = stem(part, newWood, low, radial(low, -1.10, w * .13, h * .05),
    point(-w * .13, h * .69, w * .085), .008, .003, 8, 10);

  function leader(shoot, count, first, offset, scale, bottomRadius, tipRadius) {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), nodeT = lerp(first, .96, t) + vary(-.013, .013);
      const node = shoot.getPointAt(nodeT), yaw = offset + i * spiral + vary(-.27, .27);
      nodeCollar(part, scar, shoot, nodeT, lerp(bottomRadius, tipRadius, nodeT));
      const run = w * scale * vary(.052, .078), rise = h * scale * vary(.011, .024);
      const base = radial(node, yaw, run, rise);
      stem(part, petiole, node, radial(node, yaw - .08, run * .5, rise * .75),
        base, .0033 * scale, .0012 * scale, 4, 7);
      const young = i === count - 1;
      const length = w * scale * vary(.47, .62) * (young ? .77 : 1);
      leaves.blade(base, yaw, length, length * vary(.52, .64), {
        tilt: young ? vary(.72, 1.05) : -.57 + .67 * t + vary(-.29, .22),
        bank: vary(-.58, .58), arch: vary(.095, .18), young,
      });
    }
    furledTip(part, stipule, shoot.getPointAt(1), offset + .35, .085 * scale, .0074 * scale);
  }
  for (const t of [.09, .19]) nodeCollar(part, scar, trunk, t, lerp(.0175, .0044, t));
  leader(trunk, 13, .26, .14, 1, .0175, .0044);
  leader(side, 8, .24, 1.72, .89, .010, .0035);
  leader(lower, 5, .40, -1.32, .82, .008, .003);
}

function aglaonema(part, { w, h, get }, soil, leaves, vary) {
  const cane = get('#586c49'), petiole = get('#71875b'), spear = get('#8da37a');
  for (let shoot = 0; shoot < 4; shoot++) {
    const axis = .64 + shoot * spiral, count = [8, 6, 5, 4][shoot];
    const root = radial(point(0, soil - .005, 0), axis, w * (.05 + shoot * .016), 0);
    const reach = w * (.035 + shoot * .010), height = h * (.32 - shoot * .06);
    const stalk = stem(part, cane, root, radial(root, axis, reach * .24, height * .52),
      radial(root, axis, reach, height), .006 - shoot * .0007, .0025, 6, 9);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), yaw = axis + i * spiral + vary(-.24, .24);
      const origin = stalk.getPointAt(.13 + .85 * t);
      const run = w * (.113 - .06 * t), rise = h * vary(.09, .15);
      const base = radial(origin, yaw, run, rise);
      stem(part, petiole, origin, radial(origin, yaw + .12, run * .32, rise * .78),
        base, .0034, .00095, 5, 7);
      const length = w * vary(.32, .44) * (1 - .18 * t - .045 * shoot);
      leaves.blade(base, yaw, length, length * vary(.41, .55), {
        tilt: -.48 + 1.49 * t + vary(-.16, .17), bank: vary(-.51, .51), arch: vary(.12, .22), young: t > .88,
      });
    }
    furledTip(part, spear, stalk.getPointAt(1), axis, h * vary(.20, .27), w * .0085);
  }
}

// Radii are relative to the catalogued contact footprint, heights to the planter height.
const pots = {
  olive: { color: '#b57050', finish: 'terracotta', height: .27, profile: [
    [1, 0], [1.023, .025], [1.025, .056], [1.01, .069], [1.23, .78], [1.24, .80],
    [1.30, .814], [1.32, .845], [1.326, .96], [1.315, .99], [1.29, 1], [1.21, 1], [1.194, .976], [1.178, .89],
  ] },
  pilea: { color: '#e3dfd2', finish: 'stoneware', height: .36, profile: [
    [1, 0], [1, .042], [1.055, .058], [1.12, .13], [1.195, .31], [1.23, .59],
    [1.229, .83], [1.21, .972], [1.19, .998], [1.16, 1], [1.132, .981], [1.137, .91],
  ] },
  ficus: { color: '#494944', finish: 'terracotta', height: .245, profile: [
    [1, 0], [1.003, .022], [1.045, .030], [1.071, .06], [1.19, .82],
    [1.204, .969], [1.198, .992], [1.182, 1], [1.126, 1], [1.113, .987], [1.11, .918],
  ] },
  aglaonema: { color: '#b6a798', finish: 'stoneware', height: .36, profile: [
    [1, 0], [1, .052], [1.064, .063], [1.133, .16], [1.22, .45], [1.25, .74],
    [1.243, .92], [1.226, .983], [1.206, 1], [1.166, .999], [1.148, .978], [1.153, .90],
  ] },
};

function planter(part, { product, h, get }, pot, vary) {
  const radius = product.baseDiameter / 2000, height = h * pot.height;
  const profile = pot.profile.map(([r, y]) => [radius * r, height * y]);
  const [soilRadius, soilY] = profile.at(-1);
  part.put(get(pot.color, pot.finish), turnedProfile([[0, 0], ...profile, [soilRadius, soilY - .004]]), 0, 0, 0);
  const soil = get('#574435', 'pottingMix');
  part.put(soil, turnedProfile([[soilRadius, soilY - .002], [soilRadius, soilY],
    [soilRadius * .78, soilY + .001], [0, soilY + .0015]]), 0, 0, 0);
  const chips = get('#604532', 'bark'), grit = get('#b9b0a0', 'terracotta');
  for (let i = 0; i < 42; i++) {
    const angle = i * spiral + vary(-.32, .32), distance = soilRadius * Math.sqrt(vary(.005, .90));
    const mineral = i % 4 === 0, size = Math.min(.005, radius * .044) * vary(.48, 1.20);
    const chip = new THREE.IcosahedronGeometry(size, 0).scale(mineral ? .78 : 1.35, .47, vary(.53, .9));
    part.put(mineral ? grit : chips, chip, distance * Math.sin(angle), soilY + .0012,
      distance * Math.cos(angle), vary(-.45, .45), angle);
  }
  return soilY;
}

function pottedPlant(species, grow, seed) {
  return (part, options) => {
    const { w, d, h, color, get } = options;
    const soilY = planter(part, options, pots[species], variation(79));
    const canopy = furnitureParts(), vary = variation(seed);
    const leaves = plantLeaves(species, get(color, species === 'ficus' ? 'waxyFoliage' : 'foliage'), vary);
    grow(canopy, options, soilY, leaves, vary);
    canopy.addMesh(leaves.mesh());

    const dimensions = new THREE.Box3(point(-w / 2, 0, -d / 2), point(w / 2, h, d / 2));
    const crown = canopy.finish(dimensions), root = part.finish(dimensions);
    const bounds = new THREE.Box3().setFromObject(crown, true);
    const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
    const soilLevel = soilY / h;
    // Fit the crown independently to preserve the centered pot and its contact diameter.
    for (const mesh of [...crown.children]) {
      mesh.geometry.translate(-center.x, -soilLevel, -center.z)
        .scale(1 / size.x, (1 - soilLevel) / (bounds.max.y - soilLevel), 1 / size.z)
        .translate(0, soilLevel, 0);
      root.add(mesh);
    }
    return root;
  };
}

export const plantModels = {
  'tabletop-olive': pottedPlant('olive', olive, 712),
  'pilea-peperomioides': pottedPlant('pilea', pilea, 6023),
  'ficus-elastica': pottedPlant('ficus', ficus, 118),
  aglaonema: pottedPlant('aglaonema', aglaonema, 431),
};
