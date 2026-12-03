import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { turnedProfile } from './furnitureGeometry.js';
import { boundBook } from './shelfBooks.js';

// 판재와 에지 밴딩 모두 긴 방향으로 무늬가 흐르도록 실제 길이로 포일의 UV를 잡는다.
function oakBoard(width, height, depth, acrossOffset) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 1, .0008);
  const { position, uv } = geometry.attributes;
  const lengthAxis = width > height ? 0 : 1;
  for (const group of geometry.groups) {
    const faceAxis = Math.floor(group.materialIndex / 2);
    const along = faceAxis === lengthAxis ? 2 : lengthAxis;
    const across = 3 - faceAxis - along;
    for (let i = group.start; i < group.start + group.count; i++) {
      uv.setXY(i, acrossOffset + position.getComponent(i, across) / .62, .5 + position.getComponent(i, along) / .96);
    }
  }
  return geometry;
}

function celadonBowl(part, get, x, y, z) {
  const foot = turnedProfile([[0, .0025], [.027, .0025], [.030, 0], [.036, 0], [.038, .002], [.038, .009]]);
  const glaze = turnedProfile([[.038, .009], [.046, .012], [.059, .018], [.073, .027], [.085, .039],
    [.093, .050], [.097, .060], [.098, .064], [.0975, .066], [.0958, .067], [.094, .066],
    [.093, .062], [.089, .053], [.082, .043], [.070, .032], [.056, .024], [.039, .018], [.021, .016], [0, .0155]]);
  part.put(get('#c2a184', 'terracotta'), foot, x, y, z);
  part.put(get('#64877a', 'stoneware'), glaze, x, y, z);
}

function budVase(part, get, x, y, z) {
  const foot = turnedProfile([[0, .002], [.020, .002], [.022, 0], [.026, 0], [.027, .002], [.027, .009]]);
  const body = turnedProfile([[.027, .009], [.032, .012], [.041, .025], [.048, .041], [.052, .058],
    [.0525, .070], [.050, .081], [.044, .091], [.034, .100], [.023, .107], [.018, .112],
    [.0173, .118], [.0173, .132], [.020, .134], [.0205, .137], [.019, .139], [.0158, .139],
    [.0148, .137], [.014, .120], [.015, .111], [.021, .103], [.032, .096], [.041, .088],
    [.046, .076], [.048, .061], [.044, .044], [.037, .029], [.025, .019], [0, .015]]);
  part.put(get('#b78d70', 'terracotta'), foot, x, y, z);
  part.put(get('#e2d8bc', 'stoneware'), body, x, y, z);
}

// The grain circles the bent side wall and runs the long way across the lid.
function ovalVeneer(profile) {
  const geometry = turnedProfile(profile).scale(1, 1, .68);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getY(i)) > .78) {
      uv.setXY(i, .48 + position.getZ(i) / .25, .5 + position.getX(i) / .31);
    } else {
      uv.setXY(i, .25 + position.getY(i) / .22, .055 + .89 * uv.getX(i));
    }
  }
  return geometry;
}

function keepsakeBox(part, get, x, y, z) {
  const wood = get('#b87d51', 'walnutVeneer');
  part.put(wood, ovalVeneer([[0, 0], [.099, 0], [.104, .002], [.105, .004], [.105, .0565],
    [.104, .058], [.102, .0585], [.102, .061], [0, .061]]), x, y, z);
  part.put(wood, ovalVeneer([[0, .059], [.105, .059], [.107, .060], [.108, .062], [.108, .071],
    [.107, .073], [.102, .074], [.098, .0745], [0, .0745]]), x, y, z);

  // A folded leather tab wraps over the edge of the oval lid.
  const tab = new THREE.Shape();
  tab.moveTo(-.055, .075);
  tab.lineTo(-.069, .075);
  tab.quadraticCurveTo(-.0755, .075, -.076, .070);
  tab.lineTo(-.077, .051);
  tab.lineTo(-.0745, .051);
  tab.lineTo(-.0735, .070);
  tab.quadraticCurveTo(-.073, .0726, -.069, .0726);
  tab.lineTo(-.055, .0726);
  tab.closePath();
  const leather = new THREE.ExtrudeGeometry(tab, { depth: .018, bevelEnabled: false, curveSegments: 7 });
  part.put(get('#794f38', 'leather'), leather.translate(0, 0, -.009).rotateY(-Math.PI / 2), x, y, z);
  const rivet = new THREE.CylinderGeometry(.0023, .0023, .0015, 16).rotateX(Math.PI / 2);
  part.put(get('#baa06c', 'satin'), rivet, x, y + .056, z - .0768);
}

function dressShelves(part, get, shelfSet, lowTop, midTop) {
  if (shelfSet === 'keepsakes') {
    boundBook(part, get, { stacked: true, edition: 3, x: .015, bottom: midTop, height: .203,
      thickness: .022, depth: .155, front: .079, yaw: Math.PI - .087 });
    keepsakeBox(part, get, -.234, lowTop, -.009);
    budVase(part, get, .264, lowTop, -.075);
    return;
  }
  boundBook(part, get, { stacked: true, edition: 20, x: -.249, bottom: midTop, height: .234,
    thickness: .026, depth: .162, front: .091, yaw: Math.PI + .024 });
  boundBook(part, get, { stacked: true, edition: 34, x: -.238, bottom: midTop + .026, height: .194,
    thickness: .019, depth: .151, front: .067, yaw: -.064 });
  celadonBowl(part, get, .012, lowTop, -.016);
}

export function holmerud(part, { w, d, h, color, get, shelfSet }) {
  const oak = get(color, 'oakFoil'), glides = get('#665d4e', 'rubber'), steel = get('#928775', 'satin');
  const left = -w / 2, right = w / 2, side = .016, pad = .004;
  const tallInside = left + side, divider = tallInside + .530;
  const lowTop = .180, lowBottom = lowTop - side, topBottom = h - .015;
  const midBottom = lowTop + .205, midTop = topBottom - .105;
  const bodyDepth = d - .004;
  function board(name, x0, x1, y0, y1, depth, offset) {
    const geometry = oakBoard(x1 - x0, y1 - y0, depth, offset);
    geometry.name = name;
    part.put(oak, geometry, (x0 + x1) / 2, (y0 + y1) / 2, 0);
  }
  board('Tabletop', left, right, topBottom, h, d, .54);
  board('Tall end panel', left, tallInside, pad, topBottom, bodyDepth, .32);
  board('Lower shelf', tallInside, right, lowBottom, lowTop, bodyDepth, .68);
  board('Short end panel', right - side, right, pad, lowBottom, bodyDepth, .46);
  board('Middle shelf', tallInside, divider, midBottom, midTop, bodyDepth - .002, .36);
  board('Shelf divider', divider, divider + side, lowTop, topBottom, bodyDepth, .62);
  board('Divider return', divider + side, divider + side + .095, lowTop, topBottom, side, .41);
  board('Lower stretcher', tallInside, right - side, .070, lowBottom, side, .57);

  for (const end of [-1, 1]) {
    const inside = end < 0 ? tallInside : divider;
    for (const z of [-.115, .115]) {
      part.box(glides, end * (w - side) / 2, pad / 2, z, .012, pad, .055, .001);
      const cam = new THREE.CircleGeometry(.0045, 16);
      part.put(steel, cam, inside - end * .00012, topBottom - .028, z, 0, -end * Math.PI / 2);
      const slot = new THREE.PlaneGeometry(.001, .0055).rotateZ(.23);
      part.put(glides, slot, inside - end * .00018, topBottom - .028, z, 0, -end * Math.PI / 2);
    }
  }
  dressShelves(part, get, shelfSet, lowTop, midTop);
}
