import * as THREE from 'three';
import { turnedProfile } from './furnitureGeometry.js';

function oakRim(radius, height) {
  const geometry = turnedProfile([
    [radius - .009, height - .002],
    [radius - .009, height - .0165],
    [radius - .0105, height - .018],
    [radius - .022, height - .018],
    [radius - .024, height - .020],
    [radius - .024, height - .068],
    [radius - .022, height - .070],
    [radius - .002, height - .070],
    [radius, height - .068],
    [radius, height - .002],
    [radius - .002, height],
    [radius - .007, height],
    [radius - .009, height - .002],
  ], 192);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const along = uv.getX(i);
    const across = (position.getY(i) - (height - .070)) / .070;
    uv.setXY(i, .25 + .40 * across, along);
  }
  return geometry;
}

function archedPanel(radius, top, upperSlot) {
  const end = radius - .015, innerFoot = end - .060;
  const bevel = .0012, halfSlot = .0124, arch = .268, joint = (top + arch) / 2;
  const profile = new THREE.Shape();
  profile.moveTo(-end, top);
  if (upperSlot) {
    profile.lineTo(-halfSlot, top);
    profile.lineTo(-halfSlot, joint - bevel);
    profile.lineTo(halfSlot, joint - bevel);
    profile.lineTo(halfSlot, top);
  }
  profile.lineTo(end, top);
  profile.lineTo(end - .003, bevel);
  profile.lineTo(innerFoot, bevel);
  const archEnd = upperSlot ? 0 : halfSlot;
  profile.bezierCurveTo(innerFoot - .047, .118, .183, arch, archEnd, arch);
  if (!upperSlot) {
    profile.lineTo(halfSlot, joint + bevel);
    profile.lineTo(-halfSlot, joint + bevel);
    profile.lineTo(-halfSlot, arch);
  }
  profile.bezierCurveTo(-.183, arch, -innerFoot + .047, .118, -innerFoot, bevel);
  profile.lineTo(-end + .003, bevel);
  profile.closePath();

  const depth = .022;
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth, curveSegments: 24, bevelEnabled: true, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel,
  }).translate(0, 0, -depth / 2);
  const { position, normal, uv } = geometry.attributes;
  const offset = upperSlot ? .43 : .54;
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    if (Math.abs(normal.getY(i)) > .8) uv.setXY(i, offset + z / .35, .5 + x / 1.2);
    else uv.setXY(i, offset + x / 1.34 + z / .8, .12 + y / .5);
  }
  return geometry;
}

export function stockholmGlassTable(part, { w, h, color, get }) {
  const radius = w / 2;
  const oak = get(color, 'oakFoil');
  function add(name, geometry, material = oak) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    part.addMesh(mesh);
    return mesh;
  }

  add('Oak veneer rim', oakRim(radius, h));
  // 유리 아래 보이는 두 아치형 판은 중앙에서 맞물린다.
  const panelTop = h - .0194;
  add('Oak arch', archedPanel(radius, panelTop, true));
  add('Crossed oak arch', archedPanel(radius, panelTop, false).rotateY(Math.PI / 2));

  // 도면의 상판은 테두리보다 10 mm 낮다.
  const top = h - .010, bottom = top - .0078, edge = radius - .010;
  const glass = add('Tempered glass top', turnedProfile([
    [0, bottom], [edge - .0007, bottom], [edge, bottom + .0007],
    [edge, top - .0007], [edge - .0007, top], [0, top],
  ], 192), get('#ffffff', 'tableGlass'));
  const root = part.finish();
  glass.castShadow = false;
  return root;
}
