import * as THREE from 'three';
import { turnedProfile } from './furnitureGeometry.js';

function veneerTop(width, depth, thickness) {
  const bevel = thickness * .16;
  const radius = depth / 2 - bevel;
  const end = (width - depth) / 2;
  const section = new THREE.Shape();
  section.absarc(end, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  section.absarc(-end, 0, radius, Math.PI / 2, 1.5 * Math.PI, false);
  section.closePath();

  const geometry = new THREE.ExtrudeGeometry(section, {
    depth: thickness - 2 * bevel, curveSegments: 32,
    bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4,
  }).rotateX(-Math.PI / 2).translate(0, bevel, 0);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    // 같은 무늬목을 상판 길이 방향으로 펼쳐 좌판에서도 무늬의 크기를 유지한다.
    uv.setXY(i, .50 + (position.getZ(i) + thickness - position.getY(i)) / .60, .5 + position.getX(i) / 1.6);
  }
  return geometry;
}

function oakColumn(radius, height, grainOffset) {
  const geometry = turnedProfile([
    [0, 0], [radius - .0015, 0], [radius, .0015],
    [radius, height - .001], [radius - .001, height], [0, height],
  ], 72);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, grainOffset + uv.getX(i) * .76, .10 + position.getY(i) / .94);
  }
  return geometry;
}

export function cereshomeOakFurniture(part, { w, d, h, color, product, get }) {
  const oak = get(color, 'oakFoil');
  const { diameter, centers, topThickness } = product.pedestal;
  const thickness = topThickness / 1000;
  const underside = h - thickness;
  part.put(oak, veneerTop(w, d, thickness), 0, underside, 0);
  for (const [index, x] of centers.entries()) {
    part.put(oak, oakColumn(diameter / 2000, underside, .04 + index * .15), x / 1000, 0, 0);
  }
}
