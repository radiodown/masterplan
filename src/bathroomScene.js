import * as THREE from 'three';
import { bathrooms } from './floorPlan84b.js';
import { addBathroomInterior, makeBathroomFinishes } from './bathroomInterior.js';

// 수평 단면을 아래에서 위로 잇고, 테두리에서 다시 안쪽 바닥까지 이어 오목한 도기를 만듭니다.
// 각 단면은 높이, 평면 외곽, 모서리의 각짐 정도(2는 타원), 명도 순입니다.
function ceramicGeometry(sections) {
  const vertices = [], colors = [], indices = [];
  const steps = 64;
  for (const [height, [x1, z1, x2, z2], exponent, tone] of sections) {
    for (let i = 0; i < steps; i++) {
      const angle = 2 * Math.PI * i / steps;
      const x = Math.cos(angle), z = Math.sin(angle);
      const radius = (Math.abs(x) ** exponent + Math.abs(z) ** exponent) ** (-1 / exponent);
      vertices.push((x1 + x2 + (x2 - x1) * radius * x) / 2, height, (z1 + z2 + (z2 - z1) * radius * z) / 2);
      colors.push(tone, tone, tone);
    }
  }
  for (let level = 0; level < sections.length - 1; level++) {
    for (let i = 0; i < steps; i++) {
      const a = level * steps + i, b = level * steps + (i + 1) % steps;
      indices.push(a, a + steps, b, b, a + steps, b + steps);
    }
  }
  // 두 뚜껑의 삼각형을 중심에서 고르게 펴서 세면볼 바닥에서도 조명이 부드럽게 이어집니다.
  for (const level of [0, sections.length - 1]) {
    const [height, [x1, z1, x2, z2], , tone] = sections[level];
    const center = vertices.length / 3;
    vertices.push((x1 + x2) / 2, height, (z1 + z2) / 2);
    colors.push(tone, tone, tone);
    for (let i = 0; i < steps; i++) {
      const a = level * steps + i, b = level * steps + (i + 1) % steps;
      if (level === 0) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function drainCoverGeometry() {
  const face = new THREE.Shape();
  face.moveTo(-.07, -.07).lineTo(.07, -.07).lineTo(.07, .07).lineTo(-.07, .07).closePath();
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      if (col === row || col === 5 - row) continue;
      const hole = new THREE.Path();
      hole.absarc((col - 2.5) * .021, (row - 2.5) * .021, .006, 0, 2 * Math.PI, true);
      face.holes.push(hole);
    }
  }
  return new THREE.ShapeGeometry(face, 4).rotateX(-Math.PI / 2);
}

export function makeBathroomFixtures(boxGeometry, surfaces) {
  const group = new THREE.Group();
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
  const drainCover = drainCoverGeometry();
  const geometries = new Set([cylinder, drainCover]);
  const finishes = { ...makeBathroomFinishes(), wall: surfaces.sharedBath, primaryWall: surfaces.primaryBath };
  const interiors = new Map();

  for (const [id, plan] of Object.entries(bathrooms)) {
    // 로컬 X는 급수 벽에서 맞은편 벽으로, Z는 안쪽 벽에서 출입구로 증가합니다.
    const room = new THREE.Group();
    room.position.set(plan.plumbingX, 0, plan.backZ);
    room.scale.x = Math.sign(plan.oppositeX - plan.plumbingX);
    group.add(room);

    function mesh(geometry, material) {
      if (geometry !== boxGeometry) geometries.add(geometry);
      const part = new THREE.Mesh(geometry, material);
      part.receiveShadow = !material.transparent;
      part.castShadow = material === finishes.glaze || material === finishes.stone;
      room.add(part);
      return part;
    }

    function block([x1, z1, x2, z2], bottom, top, material) {
      const part = mesh(boxGeometry, material);
      part.position.set((x1 + x2) / 2, (bottom + top) / 2, (z1 + z2) / 2);
      part.scale.set(x2 - x1, top - bottom, z2 - z1);
      return part;
    }

    function rod(from, to, radius, material) {
      const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
      const axis = end.clone().sub(start);
      const part = mesh(cylinder, material);
      part.position.addVectors(start, end).multiplyScalar(.5);
      part.scale.set(radius, axis.length(), radius);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
      return part;
    }

    function floorDrain(x, z, backing, cover) {
      block([x - .072, z - .072, x + .072, z + .072], .0155, .019, backing);
      mesh(drainCover, cover).position.set(x, .021, z);
    }

    const width = Math.abs(plan.oppositeX - plan.plumbingX);
    for (const z of [.96, 1.44]) rod([width, 1.12, z], [width - .07, 1.12, z], .014, finishes.chrome);
    rod([width - .07, 1.12, .95], [width - .07, 1.12, 1.45], .012, finishes.chrome);
    const ceramic = (sections, material) => mesh(ceramicGeometry(sections), material);
    interiors.set(id, addBathroomInterior(room, id, plan, finishes, { mesh, block, rod, ceramic, floorDrain }));
    room.traverse(part => { part.userData.roomId = id; });
  }

  return {
    group,
    setView(full, indoors, focusId) {
      for (const [id, interior] of interiors) interior.setView(full, indoors, id === focusId);
    },
    setWalkPosition({ x, z }) {
      for (const [id, interior] of interiors) {
        const { plumbingX, oppositeX, backZ, entryZ } = bathrooms[id];
        const nearDoor = (x - oppositeX) * Math.sign(plumbingX - oppositeX);
        interior.setReflections(nearDoor > -.7 && nearDoor <= Math.abs(plumbingX - oppositeX) &&
          z >= backZ && z <= entryZ);
      }
    },
    dispose() {
      for (const interior of interiors.values()) interior.dispose();
      for (const geometry of geometries) geometry.dispose();
      finishes.dispose();
    },
  };
}
