import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { floorSurfaceHeight, powderVanity, rooms } from './floorPlan84b.js';
import { finishes84b } from './finishSchedule84b.js';
import { makeMirrorMaterial } from './bathroomMirror.js';

export function makePowderVanity(boxGeometry, finishes, loader) {
  const group = new THREE.Group(), upper = new THREE.Group();
  group.name = '파우더룸 화장대';
  group.add(upper);
  const { counter, shelves, plinth, top, mirrorBottom, upperTop, mirrorLight } = powderVanity;
  const [wall, back, front, end] = counter;
  const [, , shelfFront, shelfEnd] = shelves;
  const stoneThickness = .024, board = .018;
  const frame = new THREE.MeshStandardMaterial({ name: '화장대 금속 테두리', color: 0x82796b, metalness: .55, roughness: .37 });
  const diffuser = new THREE.MeshBasicMaterial({ name: '거울 세로 조명', color: mirrorLight.color, toneMapped: false });

  function panel([x1, z1, x2, z2], low, high, parent = group, surface = finishes.cabinetPet) {
    const mesh = new THREE.Mesh(boxGeometry, surface);
    mesh.scale.set(x2 - x1, high - low, z2 - z1);
    mesh.position.set((x1 + x2) / 2, (low + high) / 2, (z1 + z2) / 2);
    mesh.castShadow = mesh.receiveShadow = surface !== diffuser;
    parent.add(mesh);
  }

  // 참고 사진의 얕은 서랍 아래를 바닥까지 이어지는 양문 수납장으로 구성합니다.
  const floor = floorSurfaceHeight(), kickTop = floor + .065, drawerBottom = top - stoneThickness - .115;
  const middle = (back + end) / 2, faceX = front - .009, recessX = faceX - .004;
  panel(plinth, floor, kickTop);
  panel([wall, back, front - .030, end], kickTop, top - stoneThickness);
  panel([front - .030, back + .002, recessX, end - .002], kickTop + .002, top - stoneThickness, group, frame);
  for (const [startZ, endZ] of [[back + .003, middle - .0025], [middle + .0025, end - .003]]) {
    panel([recessX, startZ, faceX, endZ], kickTop + .004, drawerBottom - .009);
  }
  panel([recessX, back + .003, faceX, end - .003], drawerBottom, top - stoneThickness - .005);
  const width = end - back, depth = front - wall;
  const stone = new RoundedBoxGeometry(depth, stoneThickness, width, 2, .003);
  // 6쪽과 7쪽의 천연석 사진은 같습니다. 대칭 반복용 맵의 한 사분면이 원래 견본 한 장입니다.
  const [sampleWidth, sampleDepth] = finishes84b.entryStone.span;
  const { position, normal, uv } = stone.attributes;
  for (let i = 0; i < position.count; i++) {
    const edge = stoneThickness / 2 - position.getY(i);
    const u = (position.getZ(i) + edge * normal.getZ(i)) / width + .5;
    const v = (position.getX(i) + edge * normal.getX(i)) / depth + .5;
    uv.setXY(i, u * sampleWidth / 2, v * sampleDepth / 2);
  }
  const slab = new THREE.Mesh(stone, finishes.entryStone);
  slab.position.set((wall + front) / 2, top - stoneThickness / 2, (back + end) / 2);
  slab.castShadow = slab.receiveShadow = true;
  group.add(slab);

  panel([wall, back, shelfFront, back + board], top, upperTop, upper);
  panel([shelfFront - board, back + board, shelfFront, shelfEnd], top, upperTop, upper);
  for (let level = 1; level <= 4; level++) {
    const height = top + (upperTop - top) * level / 4;
    panel([wall, back + board, shelfFront - board, shelfEnd], height - board, height, upper);
  }

  const [, mirrorStart, glassX, mirrorEnd] = powderVanity.mirror;
  panel([wall, mirrorStart, glassX - .001, mirrorEnd], mirrorBottom, upperTop, upper, frame);
  const glass = new THREE.PlaneGeometry(mirrorEnd - mirrorStart - .016, upperTop - mirrorBottom - .016);
  const centerZ = (mirrorStart + mirrorEnd) / 2, centerY = (mirrorBottom + upperTop) / 2;
  const room = rooms.find(({ id }) => id === 'powder');
  const [[, roomBack], [oppositeWall], [, roomEnd]] = room.boundary;
  // 거울 중앙에서 본 기본 세대의 반구 영상을 실내 마감면에 투영합니다.
  const reflection = loader.load(new URL('./assets/powder-mirror.webp', import.meta.url).href);
  reflection.colorSpace = THREE.SRGBColorSpace;
  const silver = makeMirrorMaterial(new THREE.Uniform(reflection), {
    name: '파우더룸 거울', centerZ: centerZ - roomBack, centerY, length: roomEnd - roomBack,
    depth: oppositeWall - glassX, floorY: floorSurfaceHeight(room),
  });
  const mirror = new THREE.Mesh(glass, silver);
  mirror.rotation.y = Math.PI / 2;
  mirror.position.set(glassX, centerY, centerZ);
  upper.add(mirror);
  for (const z of mirrorLight.centersZ) {
    panel([glassX, z - mirrorLight.width / 2, mirrorLight.x, z + mirrorLight.width / 2],
      mirrorLight.bottom, mirrorLight.top, upper, diffuser);
  }
  group.traverse(part => { part.userData.roomId = room.id; });

  return {
    group, upper,
    dispose() {
      glass.dispose();
      silver.dispose();
      reflection.dispose();
      stone.dispose();
      frame.dispose();
      diffuser.dispose();
    },
  };
}
