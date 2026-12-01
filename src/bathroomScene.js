import * as THREE from 'three';
import { bathrooms } from './floorPlan84b.js';

// A2-1602의 300 mm 바닥 줄눈. UV 원점은 각 욕실의 안쪽 모서리에 맞춥니다.
export function bathroomTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#b6c7c4';
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = '#859b98';
  context.fillRect(0, 0, 2, 128);
  context.fillRect(0, 0, 128, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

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

export function makeBathroomFixtures(boxGeometry) {
  const group = new THREE.Group();
  const geometries = new Set();
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 20);
  const drainCover = drainCoverGeometry();
  const finishes = {
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf1f4ee, vertexColors: true, roughness: .28 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xb7c2bd, roughness: .8 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xa7b6b8, metalness: .36, roughness: .27 }),
    grate: new THREE.MeshStandardMaterial({ color: 0x596e70, metalness: .32, roughness: .5 }),
    grip: new THREE.MeshStandardMaterial({ color: 0xb5c4c1, roughness: .7 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x8bc3c7, transparent: true, opacity: .24, depthWrite: false }),
    glassEdge: new THREE.MeshStandardMaterial({ color: 0x80abaa, roughness: .35 }),
  };

  function piece(parent, geometry, finish) {
    const mesh = new THREE.Mesh(geometry, finishes[finish]);
    parent.add(mesh);
    if (geometry !== boxGeometry) geometries.add(geometry);
    return mesh;
  }

  function block(parent, [x1, z1, x2, z2], bottom, top, finish) {
    const mesh = piece(parent, boxGeometry, finish);
    mesh.position.set((x1 + x2) / 2, (bottom + top) / 2, (z1 + z2) / 2);
    mesh.scale.set(x2 - x1, top - bottom, z2 - z1);
  }

  function rod(parent, from, to, radius, finish = 'chrome') {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const axis = end.clone().sub(start);
    const mesh = piece(parent, cylinder, finish);
    mesh.position.addVectors(start, end).multiplyScalar(.5);
    mesh.scale.set(radius, axis.length(), radius);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  }

  function pipe(parent, points, radius) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    piece(parent, new THREE.TubeGeometry(path, 20, radius, 10, false), 'chrome');
  }

  function floorDrain(parent, x, z) {
    block(parent, [x - .072, z - .072, x + .072, z + .072], .015, .019, 'grate');
    piece(parent, drainCover, 'chrome').position.set(x, .021, z);
  }

  function washbasin(parent) {
    piece(parent, ceramicGeometry([
      [.65, [.13, 1.065, .475, 1.488], 4, .68],
      [.795, [.10, 1.016, .54, 1.537], 10, .91],
      [.82, [.10, 1.016, .54, 1.537], 10, 1],
      [.82, [.235, 1.035, .519, 1.518], 8, .96],
      [.79, [.243, 1.046, .508, 1.507], 6, .76],
      [.694, [.278, 1.126, .444, 1.427], 4, .69],
    ]), 'ceramic');
    const z = 1.276;
    rod(parent, [.32, .694, z], [.32, .698, z], .021);
    rod(parent, [.17, .82, z], [.17, .85, z], .029);
    pipe(parent, [[.17, .825, z], [.17, .94, z], [.196, .967, z], [.295, .952, z], [.308, .937, z]], .017);
    block(parent, [.15, z - .009, .225, z + .009], .971, .981, 'chrome');
    pipe(parent, [[.32, .66, z], [.32, .52, z], [.29, .48, z], [.24, .51, z], [.23, .555, z], [.116, .555, z]], .019);
    floorDrain(parent, .325, z);
  }

  function toilet(parent, closedLid) {
    const rim = [.167, 1.825, .72, 2.225];
    piece(parent, ceramicGeometry([
      [.016, [.158, 1.891, .597, 2.159], 3, .73],
      [.12, [.159, 1.895, .571, 2.155], 3, .77],
      [.255, [.153, 1.86, .65, 2.19], 2.8, .87],
      [.394, rim, 2.6, .94],
      [.415, rim, 2.6, .77],
      [.433, [.181, 1.83, .718, 2.22], 2.5, 1],
      [.433, [.301, 1.883, .666, 2.167], 2.2, .97],
      [.392, [.312, 1.894, .654, 2.156], 2.1, .75],
      [.272, [.323, 1.97, .467, 2.08], 2, .57],
    ]), 'ceramic');
    const cisternFront = closedLid ? .28 : .196;
    piece(parent, ceramicGeometry([
      [.39, [.03, 1.855, cisternFront - .015, 2.195], 7, .80],
      [.738, [.022, 1.825, cisternFront, 2.225], 9, .93],
      [.755, [.022, 1.825, cisternFront, 2.225], 9, 1],
    ]), 'ceramic');
    const flushX = closedLid ? .068 : .106;
    rod(parent, [flushX, .754, 2.025], [flushX, .759, 2.025], .022);
    if (closedLid) {
      piece(parent, ceramicGeometry([
        [.432, [.214, 1.823, .736, 2.227], 4, .77],
        [.451, [.215, 1.823, .736, 2.227], 4, .97],
        [.463, [.229, 1.833, .725, 2.217], 4, 1],
      ]), 'ceramic');
    }
  }

  function wallMixer(parent, wall, y, z) {
    for (const offset of [-.075, .075]) {
      rod(parent, [wall, y, z + offset], [wall + .063, y, z + offset], .021);
    }
    rod(parent, [wall + .063, y, z - .105], [wall + .063, y, z + .105], .025);
  }

  function bathtub(parent, inset, width, depth) {
    const apron = [inset, 0, width, depth];
    piece(parent, ceramicGeometry([
      [.016, apron, 40, .74], [.503, apron, 40, .9], [.53, apron, 40, 1],
      [.53, [.157, .066, width - .064, depth - .066], 14, .96],
      [.49, [.17, .08, width - .082, depth - .08], 12, .82],
      [.157, [.208, .147, 1.195, .754], 10, .72],
      [.137, [.223, .161, 1.18, .74], 9, .80],
    ]), 'ceramic');
    rod(parent, [.292, .137, .451], [.292, .141, .451], .033);
    wallMixer(parent, inset, .71, .451);
    pipe(parent, [[inset + .06, .71, .451], [.22, .70, .451], [.315, .685, .451], [.325, .662, .451]], .018);

    // 욕조 바닥에 그려진 세 줄의 돌기와 배수구입니다.
    const dots = new THREE.InstancedMesh(cylinder, finishes.grip, 19);
    const transform = new THREE.Object3D();
    transform.scale.set(.013, .002, .013);
    let index = 0;
    for (let row = 0; row < 3; row++) {
      const count = row === 1 ? 7 : 6;
      for (let col = 0; col < count; col++) {
        transform.position.set(.445 + col * .099 - (row === 1 ? .0495 : 0), .138, .351 + row * .1);
        transform.updateMatrix();
        dots.setMatrixAt(index++, transform.matrix);
      }
    }
    parent.add(dots);
  }

  function shower(parent, inset, width, depth) {
    const line = depth - .019;
    block(parent, [inset, depth - .035, width, depth], .015, .048, 'stone');
    function panel(frame, start, end) {
      block(frame, [start, -.005, end, .005], .05, 1.94, 'glass');
      block(frame, [start, -.006, end, .006], 1.932, 1.941, 'glassEdge');
      block(frame, [end - .008, -.006, end, .006], .05, 1.932, 'glassEdge');
    }
    const fixed = new THREE.Group();
    fixed.position.z = line;
    parent.add(fixed);
    panel(fixed, inset + .01, .9);
    block(fixed, [inset, -.015, inset + .026, .015], .048, 1.941, 'chrome');
    const leaf = new THREE.Group();
    leaf.position.set(width - .037, 0, line);
    leaf.rotation.y = -Math.PI / 12;
    parent.add(leaf);
    panel(leaf, -.645, 0);
    for (const y of [.32, 1.65]) block(fixed, [width - .052, -.014, width, .014], y, y + .055, 'chrome');
    pipe(leaf, [[-.57, .95, .004], [-.57, .96, .04], [-.57, 1.105, .04], [-.57, 1.115, .004]], .01);

    floorDrain(parent, .33, .675);
    const z = .451;
    wallMixer(parent, inset, .96, z);
    block(parent, [.17, .282, .216, .651], .938, .977, 'chrome');
    rod(parent, [inset + .065, .965, z], [inset + .065, 2.05, z], .014);
    pipe(parent, [[inset + .065, 2.04, z], [inset + .07, 2.09, z], [.22, 2.105, z], [.56, 2.105, z], [.573, 2.07, z]], .014);
    block(parent, [.473, .305, .673, .6], 2.045, 2.07, 'chrome');
    block(parent, [.482, .315, .664, .59], 2.042, 2.045, 'grate');
    const shelf = piece(parent, new THREE.CylinderGeometry(.218, .218, .02, 24, 1, false, 0, Math.PI / 2), 'stone');
    shelf.position.set(inset, 1.11, 0);
  }

  for (const [roomId, plan] of Object.entries(bathrooms)) {
    // 로컬 X는 급수 벽에서 맞은편 벽으로, Z는 안쪽 벽에서 출입구로 증가합니다.
    const room = new THREE.Group();
    room.position.set(plan.plumbingX, 0, plan.backZ);
    room.scale.x = Math.sign(plan.oppositeX - plan.plumbingX);
    group.add(room);
    const width = Math.abs(plan.oppositeX - plan.plumbingX);
    const inset = Math.abs(plan.wetWallX - plan.plumbingX);
    const depth = plan.stepZ - plan.backZ;
    const ledge = [0, depth, .12, plan.entryZ - plan.backZ];
    block(room, ledge, .015, .69, 'stone');
    block(room, [0, depth, .126, ledge[3]], .69, .715, 'stone');
    washbasin(room);
    toilet(room, plan.fixture === 'shower');
    for (const z of [.96, 1.44]) rod(room, [width, 1.12, z], [width - .07, 1.12, z], .014);
    rod(room, [width - .07, 1.12, .95], [width - .07, 1.12, 1.45], .012);
    if (plan.fixture === 'tub') bathtub(room, inset, width, depth);
    else shower(room, inset, width, depth);
    room.traverse(part => { part.userData.roomId = roomId; });
  }

  return {
    group,
    dispose() {
      group.traverse(mesh => { if (mesh.isInstancedMesh) mesh.dispose(); });
      for (const geometry of geometries) geometry.dispose();
      for (const finish of Object.values(finishes)) finish.dispose();
    },
  };
}
