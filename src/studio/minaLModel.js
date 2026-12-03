import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { turnedProfile } from './furnitureGeometry.js';

// LH65 rear elevation, in mm. The charging socket sits just above the rolled foot.
const rimY = 4.85, shadeY = 103.65, neckRadius = 7.95, socketY = 7.1;

function opening(centerX, centerY, width, height) {
  const radius = height / 2, flat = (width - height) / 2;
  const columns = [];
  for (let i = 0; i <= 16; i++) {
    const angle = Math.PI * i / 16;
    columns.push([centerX + (i <= 8 ? -flat : flat) - radius * Math.cos(angle), centerY, radius * Math.sin(angle)]);
    if (i === 8 && flat > 0) columns.push([centerX + flat, centerY, radius]);
  }
  const outline = [
    ...columns.map(([x, y, half]) => new THREE.Vector2(x, y + half)),
    ...columns.slice(1, -1).reverse().map(([x, y, half]) => new THREE.Vector2(x, y - half)),
  ];
  return { centerX, width, columns, outline };
}

export function minaL(part, get, color, product) {
  const baseRadius = product.baseDiameter / 2;
  const slope = (baseRadius - neckRadius) / (shadeY - rimY);
  const radiusAt = y => baseRadius - (y - rimY) * slope;
  const socketRadius = radiusAt(socketY);
  const aluminium = get(color, 'polishedAluminium');
  const rubber = get('#343536', 'rubber');
  const socket = opening(0, socketY, 9, 3);
  const indicator = opening(-7.2, 6.95, .55, .55);
  function add(name, geometry, material) {
    const mesh = new THREE.Mesh(geometry.scale(.001, .001, .001), material);
    mesh.name = name;
    part.addMesh(mesh);
  }

  // Unroll the cone at the port height. The same mapping shapes the cut edges,
  // socket walls and lens, so the opening stays recessed even in a grazing view.
  function wrap(geometry) {
    const { position, normal } = geometry.attributes;
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const angle = Math.PI + position.getX(i) / socketRadius;
      const y = position.getY(i), r = radiusAt(y) + position.getZ(i);
      const sin = Math.sin(angle), cos = Math.cos(angle);
      n.fromBufferAttribute(normal, i);
      const tangent = n.x * socketRadius / r;
      n.set(cos * tangent + sin * n.z, n.y + slope * n.z, -sin * tangent + cos * n.z).normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
      position.setXYZ(i, r * sin, y, r * cos);
    }
    return geometry;
  }

  const holes = [socket, indicator];
  const circle = Array.from({ length: 129 }, (_, i) => [(i / 64 - 1) * Math.PI * socketRadius, socketY, 0]);
  const columns = circle.filter(([x]) => holes.every(hole => Math.abs(x - hole.centerX) > hole.width / 2))
    .concat(...holes.map(hole => hole.columns)).sort(([x], [other]) => x - other);
  const upper = new THREE.PlaneGeometry(1, 1, columns.length - 1, 1);
  const lower = upper.clone();
  columns.forEach(([x, y, half], i) => {
    upper.attributes.position.setXYZ(i, x, shadeY, 0);
    upper.attributes.position.setXYZ(i + columns.length, x, y + half, 0);
    lower.attributes.position.setXYZ(i, x, y - half, 0);
    lower.attributes.position.setXYZ(i + columns.length, x, rimY, 0);
  });
  add('Polished aluminium cone', mergeGeometries([wrap(upper), wrap(lower)]), aluminium);

  const lip = turnedProfile([[36.2, .50], [37.3, .50], [38.7, .68], [40.15, 1.04],
    [41.49, 1.59], [42.63, 2.31], [43.53, 3.22], [baseRadius, 4.12], [baseRadius, rimY]], 128);
  add('Rolled aluminium foot', lip, aluminium);
  add('Non-slip ring', turnedProfile([[26.4, .52], [27.0, .12], [27.6, 0], [35.9, 0],
    [36.4, .15], [36.6, .50], [36.6, .58]], 96), rubber);
  add('Wireless charging pad', turnedProfile([[0, .40], [25.9, .40], [26.35, .48], [26.65, .54]], 96),
    get('#616264', 'satin'));

  function recess({ outline }, depth, name, lining, back) {
    const wall = new THREE.PlaneGeometry(1, 1, outline.length, 1);
    for (let i = 0; i <= outline.length; i++) {
      const { x, y } = outline[i % outline.length];
      wall.attributes.position.setXYZ(i, x, y, 0);
      wall.attributes.position.setXYZ(i + outline.length + 1, x, y, -depth);
    }
    wall.computeVertexNormals();
    add(name + ' wall', wrap(wall), lining);
    const face = new THREE.ShapeGeometry(new THREE.Shape(outline)).translate(0, 0, -depth);
    add(name, wrap(face), back);
  }
  recess(socket, 3, 'USB-C socket', get('#8b8d8f', 'metal'), get('#17191b', 'rubber'));
  const tongue = new RoundedBoxGeometry(6.85, .53, 1.65, 2, .2).translate(0, socketY, -1.9);
  add('USB-C tongue', wrap(tongue), get('#494a48', 'satin'));
  recess(indicator, .12, 'Charge indicator', rubber, get('#53585a', 'lacquer'));

  // Tangent curves follow the broad crown and the small return at the diffuser lip.
  const shade = new THREE.Path();
  shade.moveTo(0, shadeY);
  shade.lineTo(69.45, shadeY);
  shade.quadraticCurveTo(70, shadeY, 70, 104.2);
  shade.bezierCurveTo(69.37, 112.8, 67.68, 121.34, 64.85, 129.76);
  shade.bezierCurveTo(60.90, 141.54, 54.43, 150.17, 46.08, 156.78);
  shade.bezierCurveTo(34.55, 165.91, 17.7, 170, 0, 170);
  const dome = new THREE.LatheGeometry(shade.getPoints(12), 128);
  const { position, uv } = dome.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - shadeY) / (170 - shadeY));
  add('Opal ABS push dome', dome, get(product.lights[0].color, 'opalDiffuser'));
}
