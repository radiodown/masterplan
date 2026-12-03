import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function roundedLoop(width, depth, radius) {
  const rx = width / 2 - radius, rz = depth / 2 - radius;
  const corners = [[rx, rz], [-rx, rz], [-rx, -rz], [rx, -rz]];
  const points = [];
  for (let corner = 0; corner < 4; corner++) {
    const [cx, cz] = corners[corner];
    const endAngle = (corner + 1) * Math.PI / 2;
    for (let k = 0; k <= 6; k++) {
      const angle = (corner + k / 6) * Math.PI / 2;
      points.push([cx + radius * Math.cos(angle), cz + radius * Math.sin(angle)]);
    }
    const [nx, nz] = corners[(corner + 1) % 4];
    points.push([(cx + nx) / 2 + radius * Math.cos(endAngle), (cz + nz) / 2 + radius * Math.sin(endAngle)]);
  }
  return points;
}

function surface(vertices, indices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// 단면은 아래에서 위로 이으며, 중심을 옮기면 비스듬한 다리도 양 끝이 수평이 된다.
export function loft(rows, radius) {
  const vertices = [], indices = [];
  let count;
  for (const [y, w, d, centerX = 0, centerZ = 0] of rows) {
    const rim = roundedLoop(w, d, Math.min(radius, w * .48, d * .48));
    count = rim.length;
    for (const [x, z] of rim) vertices.push(centerX + x, y, centerZ + z);
  }
  const top = (rows.length - 1) * count;
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    for (let row = 0; row < rows.length - 1; row++) {
      const a = row * count + i, b = row * count + next;
      indices.push(a, a + count, b + count, a, b + count, b);
    }
    if (i > 0 && i < count - 1) indices.push(0, i, i + 1, top, top + i + 1, top + i);
  }
  return surface(vertices, indices);
}

export function cushion(width, height, depth, pillow = false) {
  const profile = pillow
    ? [[-.50, .39], [-.41, .75], [-.20, .945], [0, 1], [.15, .966], [.35, .86], [.47, .65], [.50, .36]]
    : [[-.50, .70], [-.44, .94], [-.29, .99], [-.08, 1], [.20, .997], [.36, .984], [.46, .923], [.53, .66], [.55, .32]];
  const radius = Math.min(width, depth) * (pillow ? .16 : .105);
  const geometry = loft(profile.map(([y, size]) => [y * height, width * size, depth * size]), radius);
  if (pillow) {
    const points = geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const nx = points.getX(i) * 2 / width, nz = points.getZ(i) * 2 / depth;
      const corner = Math.abs(nx * nz) ** 1.5;
      points.setY(i, points.getY(i) * (1 - .76 * corner + .055 * corner * Math.cos(17 * nx - 9 * nz)));
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

// Keep enough samples on the broad faces for the shallow cushion crown, and around each rolled edge.
function panelAxis(t, half, radius) {
  const a = Math.abs(t), flat = half - radius;
  return Math.sign(t) * (a <= .6 ? flat * a / .6 : flat + radius * (a - .6) / .4);
}

export function upholsteredPanel(w, h, d, edge, crown, horizontalBand, lowerEdge = edge) {
  const geometry = new THREE.BoxGeometry(2, 2, 2, 30, 20, 30);
  const { position, normal, uv } = geometry.attributes;
  const point = new THREE.Vector3(), core = new THREE.Vector3(), n = new THREE.Vector3();
  const hw = w / 2, hh = h / 2, hd = d / 2;
  for (let i = 0; i < position.count; i++) {
    const front = normal.getZ(i) !== 0, top = normal.getY(i) !== 0;
    const r = THREE.MathUtils.lerp(lowerEdge, edge, THREE.MathUtils.smoothstep(position.getY(i), -.65, .35));
    point.set(panelAxis(position.getX(i), hw, r), panelAxis(position.getY(i), hh, r), panelAxis(position.getZ(i), hd, r));
    core.set(THREE.MathUtils.clamp(point.x, r - hw, hw - r), THREE.MathUtils.clamp(point.y, r - hh, hh - r),
      THREE.MathUtils.clamp(point.z, r - hd, hd - r));
    n.copy(point).sub(core).normalize();
    point.copy(core).addScaledVector(n, r);
    const px = point.x / hw, pz = point.z / hd;
    const fx = 1 - px ** 4, fz = 1 - pz ** 4, lift = crown * Math.max(n.y, 0);
    point.y += lift * fx * fz;
    n.x += lift * 4 * px ** 3 * fz / hw;
    n.z += lift * 4 * pz ** 3 * fx / hd;
    n.normalize();
    position.setXYZ(i, point.x, point.y, point.z);
    normal.setXYZ(i, n.x, n.y, n.z);
    // The horizontal cushion boxing is a separate cut of cloth from the front-to-back seat top.
    const along = front ? point.x : point.z;
    let u = top ? point.x : horizontalBand ? point.y : along;
    const v = top ? point.z : horizontalBand ? along : point.y;
    u += .00065 * Math.sin(8 * v + 2.2 * Math.sin(4 * u));
    uv.setXY(i, u, v);
  }
  geometry.clearGroups();
  return geometry;
}

export function piping(width, depth, radius, cord, spacing) {
  const rim = roundedLoop(width, depth, radius);
  if (!spacing) return pipingAlong(rim, cord);
  const sampled = rim.flatMap(([x, z], i) => {
    const [nx, nz] = rim[(i + 1) % rim.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(nx - x, nz - z) / spacing));
    return Array.from({ length: steps }, (_, j) => [x + (nx - x) * j / steps, z + (nz - z) * j / steps]);
  });
  return pipingAlong(sampled, cord);
}

export function pipingAlong(rim, cord) {
  const vertices = [], indices = [];
  const sides = 6;
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i];
    const next = (i + 1) % rim.length;
    const before = rim[(i + rim.length - 1) % rim.length], after = rim[next];
    const tangent = new THREE.Vector2(after[0] - before[0], after[1] - before[1]).normalize();
    for (let j = 0; j < sides; j++) {
      const angle = 2 * Math.PI * j / sides;
      vertices.push(x + tangent.y * cord * Math.cos(angle), cord * Math.sin(angle), z - tangent.x * cord * Math.cos(angle));
      const k = (j + 1) % sides;
      indices.push(i * sides + j, i * sides + k, next * sides + k,
        i * sides + j, next * sides + k, next * sides + j);
    }
  }
  return surface(vertices, indices);
}

// 매트리스 윗면에서 모서리를 둥글게 돌아 밑단이 옆으로 늘어지도록 한다.
function clothEdge(t, span, rollStart, rollEnd) {
  if (t <= rollStart) return [t / rollStart * (span - .022), 0];
  const turn = Math.min(1, (t - rollStart) / (rollEnd - rollStart)) * Math.PI / 2;
  const hanging = Math.max(0, (t - rollEnd) / (1 - rollEnd));
  return [span - .022 + .049 * Math.sin(turn), .049 * (1 - Math.cos(turn)) + .084 * hanging];
}

export function duvet(width, headZ, footZ, height, from, to) {
  const vertices = [], indices = [];
  const across = 56, along = Math.ceil(62 * (to - from));
  for (let row = 0; row <= along; row++) {
    const v = from + (to - from) * row / along;
    const [alongTop, footDrop] = clothEdge(v, footZ - headZ, .845, .93);
    for (let col = 0; col <= across; col++) {
      const u = col / across * 2 - 1;
      const [acrossTop, sideDrop] = clothEdge(Math.abs(u), width / 2, .84, .94);
      const hem = Math.max(sideDrop, footDrop) + .15 * Math.min(sideDrop, footDrop);
      const ridge = v - .59 + .18 * u + .05 * Math.cos(3 * u);
      const fold = .023 * Math.exp(-ridge * ridge / .0029) * (.56 + .44 * u)
        + .010 * Math.sin(11 * u + 6 * v) * Math.sin(4 * v + u) + .005 * Math.cos(19 * v - 7 * u);
      const turnback = .024 * Math.exp(-((v - .17) ** 2) / .0008);
      const x = Math.sign(u) * (acrossTop + sideDrop * .075 * Math.sin(19 * v));
      const z = headZ + alongTop + (.013 * Math.sin(3 * u + v) + .009 * Math.cos(7 * u)) * (1 - v) + footDrop * .08 * Math.sin(13 * u);
      vertices.push(x, height - hem + fold + turnback, z);
      if (row < along && col < across) {
        const a = row * (across + 1) + col;
        indices.push(a, a + across + 1, a + 1, a + 1, a + across + 1, a + across + 2);
      }
    }
  }
  return surface(vertices, indices);
}

// 배선 구멍으로 아래쪽 트레이가 보이도록 상판 단면에서 구멍을 뺀다.
export function deskTop(width, thickness, depth, holeX, holeZ, radius) {
  const shape = new THREE.Shape();
  const w = width / 2, d = depth / 2;
  shape.moveTo(-w, -d);
  shape.lineTo(w, -d);
  shape.lineTo(w, d);
  shape.lineTo(-w, d);
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(holeX, -holeZ, radius, 0, 2 * Math.PI, true);
  shape.holes.push(hole);
  return horizontalBoard(shape, thickness);
}

export function mediaTop(width, thickness, depth) {
  const shape = new THREE.Shape();
  const w = width / 2, d = depth / 2;
  shape.moveTo(-w, -d);
  shape.lineTo(w, -d);
  shape.lineTo(w, d);
  shape.lineTo(.075, d);
  shape.quadraticCurveTo(.068, d - .035, .053, d - .035);
  shape.lineTo(-.053, d - .035);
  shape.quadraticCurveTo(-.068, d - .035, -.075, d);
  shape.lineTo(-w, d);
  shape.closePath();
  return horizontalBoard(shape, thickness);
}

function horizontalBoard(shape, thickness) {
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 16 })
    .rotateX(-Math.PI / 2).translate(0, -thickness / 2, 0);
}

export function turnedProfile(profile, segments = 64) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

function metricUV(geometry) {
  const position = geometry.attributes.position, normal = geometry.attributes.normal;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 3) {
    const nx = Math.abs(normal.getX(i) + normal.getX(i + 1) + normal.getX(i + 2));
    const ny = Math.abs(normal.getY(i) + normal.getY(i + 1) + normal.getY(i + 2));
    const nz = Math.abs(normal.getZ(i) + normal.getZ(i + 1) + normal.getZ(i + 2));
    for (let j = i; j < i + 3; j++) {
      uv[2 * j] = nx > ny && nx > nz ? position.getZ(j) : position.getX(j);
      uv[2 * j + 1] = ny >= nx && ny >= nz ? position.getZ(j) : position.getY(j);
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function furnitureParts() {
  const batches = new Map();
  const meshes = [];
  function put(material, source, x, y, z, pitch = 0, yaw = 0) {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (!source.attributes.uv || material.map?.wrapS === THREE.RepeatWrapping) metricUV(geometry);
    geometry.rotateX(pitch).rotateY(yaw).translate(x, y, z);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }
  return {
    put,
    // Complete meshes retain shared vertices, e.g. the thousands of bent yarns in a deep-pile rug.
    addMesh(mesh) { meshes.push(mesh); },
    box(material, x, y, z, width, height, depth, radius = .002) {
      put(material, new RoundedBoxGeometry(width, height, depth, radius > .01 ? 2 : 1, radius), x, y, z);
    },
    leg(material, bottom, top, footRadius, shoulderRadius) {
      const start = new THREE.Vector3(...bottom), end = new THREE.Vector3(...top);
      const direction = end.clone().sub(start);
      const geometry = new THREE.CylinderGeometry(shoulderRadius, footRadius, direction.length(), 20);
      // 다리를 기울이기 전에 나뭇결을 길이 방향으로 맞춘다.
      const uv = geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * direction.length(), uv.getX(i) * 2 * Math.PI * shoulderRadius);
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
      const middle = start.lerp(end, .5);
      geometry.translate(middle.x, middle.y, middle.z);
      if (!batches.has(material)) batches.set(material, []);
      batches.get(material).push(geometry.toNonIndexed());
    },
    finish(referenceBounds) {
      const group = new THREE.Group();
      for (const [material, pieces] of batches) {
        group.add(new THREE.Mesh(mergeGeometries(pieces), material));
      }
      for (const mesh of meshes) group.add(mesh);
      // 기울어진 등받이와 다리까지 포함한 외곽을 편집기의 중심과 단위 치수에 맞춘다.
      const bounds = referenceBounds ?? new THREE.Box3().setFromObject(group, true);
      const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
      for (const mesh of group.children) {
        mesh.castShadow = !mesh.material.transparent;
        mesh.receiveShadow = true;
        mesh.geometry.translate(-center.x, -bounds.min.y, -center.z).scale(1 / size.x, 1 / size.y, 1 / size.z);
        mesh.geometry.computeBoundingBox();
        mesh.geometry.computeBoundingSphere();
      }
      return group;
    },
  };
}
