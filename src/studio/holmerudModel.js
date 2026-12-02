import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

export function holmerud(part, { w, d, h, color, get }) {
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
}
