import {
  balconyDoor, bathrooms, bathServiceBoundary, doorLeaf, doors, facadeOpenings, floorSurfaceHeight, interiorCeilingHeight, interiorWalls,
  kitchenWorktop, perimeterWalls, refrigeratorCabinet, rooms, showerScreenLayout, unitInteriorBoundary,
} from '../floorPlan84b.js';
import { customSize, furnishingTypes, modelPatch, productDimensions, productOf } from './productCatalog.js';

export const limits = {
  width: [50, 6000], depth: [50, 6000], height: [50, Math.round(interiorCeilingHeight * 1000)],
  x: [-1000, 11500], z: [-1000, 16500], rotation: [0, 359],
};

export const viewpoints = {
  living: [4.54, 10.91, 139, -9], kitchen: [7.36, 9.26, 99, -7], 'bedroom-1': [3.05, 11.54, 235, -8],
  'bedroom-2': [5.75, 5.50, 37], 'bedroom-3': [4.29, 2.60, 59, -9], entry: [2.78, 5.78, 85],
  corridor: [4.46, 6, 180], 'pantry-1': [2.72, 6.94, 90], 'pantry-2': [5.55, 6.79, 90],
  'bedroom-1-dressing': [1.12, 7.98, 18], 'bedroom-2-dressing': [7.05, 7.02, 70],
  powder: [1.44, 9.82, 270], 'shared-bath': [3.65, 4.16, 291, -16], 'primary-bath': [2.115, 9.80, 69, -29],
  utility: [9.16, 6.72, 60], balcony: [2.85, 14.66, 180], 'outdoor-unit': [.82, 14.72, 180],
};

function createItem(id, productId, x, z, rotation = 0) {
  const item = productId ? modelPatch(productId) : { type: 'custom', name: furnishingTypes.custom.name, ...productDimensions(customSize) };
  return { id, ...item, x, z, rotation };
}

export const fridgeBayRect = refrigeratorCabinet.opening;
const [bayLeft, bayBack, bayRight, bayFront] = fridgeBayRect.map((value) => Math.round(value * 1000));
export const fridgeBaySize = [bayRight - bayLeft, bayFront - bayBack, Math.round(refrigeratorCabinet.openingHeight * 1000)];

export function fridgeBayPose(depth) {
  const backGap = Math.max(0, Math.min(20, fridgeBaySize[1] - depth));
  return { x: Math.round((bayLeft + bayRight) / 2), z: bayBack + Math.ceil(depth / 2) + backGap, rotation: 0 };
}

const fridgeExample = createItem('example-fridge', 'RF60DB9KF201', 0, 0);
export const exampleLayout = [
  createItem('example-sofa', '694.828.31', 4610, 12850, 270),
  createItem('example-console', '902.945.26', 7970, 12850, 90),
  createItem('example-coffee', '704.499.06', 6080, 12900, 90),
  createItem('example-table', '803.657.17', 5410, 9620),
  createItem('example-bed', '890.052.64', 1490, 12560),
  createItem('example-desk', '803.542.76', 7120, 2650, 180),
  { ...fridgeExample, ...fridgeBayPose(fridgeExample.depth) },
  createItem('example-dining-chair-1', '804.572.36', 5070, 8950),
  createItem('example-dining-chair-2', '804.572.36', 5070, 10290, 180),
  createItem('example-dining-chair-3', '804.572.36', 5750, 8950),
  createItem('example-dining-chair-4', '804.572.36', 5750, 10290, 180),
  createItem('example-side-table', '004.119.97', 4610, 11390),
  createItem('example-nessino', '0039070A', 4610, 11390),
  createItem('example-reading-chair', '192.407.88', 7420, 14300, 116),
  createItem('example-reading-light', '1640W10APP', 8130, 14060),
  createItem('example-study-chair', '804.572.36', 7290, 2090),
  createItem('example-study-drawers', '404.735.49', 6380, 2610, 180),
  createItem('example-bookcase', '005.220.47', 5030, 310),
  createItem('example-shelf', '703.518.86', 5720, 3470),
  createItem('example-task-light', 'A011800', 6850, 2550),
  createItem('example-pendant', '1053010A', 5410, 9620),
];

export const fixedFixtures = [
  ...refrigeratorCabinet.endPanels, refrigeratorCabinet.storage, refrigeratorCabinet.backPanel,
  ...kitchenWorktop.sections,
];

const asFootprint = ([x1, z1, x2, z2]) => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, width: x2 - x1, depth: z2 - z1, angle: 0 });
const toFootprint = ({ x, z, width, depth, rotation }) =>
  ({ x: x / 1000, z: z / 1000, width: width / 1000, depth: depth / 1000, angle: rotation * Math.PI / 180 });
const architecture = [...perimeterWalls, ...interiorWalls, ...facadeOpenings.map(([rect]) => rect)].map(asFootprint);
const bathFixtures = Object.values(bathrooms).flatMap((bath) => {
  const { plumbingX, wetWallX, oppositeX, backZ, stepZ, fixture } = bath;
  const sign = Math.sign(oppositeX - plumbingX);
  const inset = Math.abs(wetWallX - plumbingX);
  function footprint([left, top, right, bottom]) {
    const a = plumbingX + sign * left, b = plumbingX + sign * right;
    return asFootprint([Math.min(a, b), backZ + top, Math.max(a, b), backZ + bottom]);
  }
  const fixtures = [[.101, 1.016, .54, 1.537], [.105, 1.825, .74, 2.225]].map(footprint);
  if (fixture === 'tub') return [...fixtures, footprint([inset, 0, Math.abs(oppositeX - plumbingX), stepZ - backZ])];
  const { start, end, hinge, z, length, tipX, tipZ } = showerScreenLayout(bath);
  return [...fixtures, footprint([start, z - .01, end, z + .01]), {
    x: plumbingX + sign * (hinge + tipX) / 2, z: backZ + (z + tipZ) / 2,
    width: length, depth: .012, angle: Math.atan2(tipZ - z, sign * (tipX - hinge)),
  }];
});
const fixedObstacles = [
  ...fixedFixtures.map(rect => ({ ...asFootprint(rect), top: kitchenWorktop.sections.includes(rect) ? 910 : Infinity })), ...bathFixtures,
  asFootprint([...bathServiceBoundary[0], ...bathServiceBoundary[2]]), asFootprint(balconyDoor),
];
const cabinetOpening = asFootprint(fridgeBayRect);
const doorTop = door => door.bathroom ? 2200 : door.entrance ? 2180 : 2100;
const thresholdObstacles = doors.map(door => ({ ...asFootprint(door.rect), top: doorTop(door) }));
const leafObstacles = doors.map((door) => {
  const { x, z, width, depth, openAngle: angle } = doorLeaf(door);
  return { x: x + Math.cos(angle) * width / 2, z: z + Math.sin(angle) * width / 2, width, depth, angle, top: doorTop(door) };
});
const doorObstacles = [...thresholdObstacles, ...leafObstacles];
const walkingObstacles = [...architecture, ...fixedObstacles, ...leafObstacles];

function corners({ x, z, width, depth, angle }) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const a = u * width / 2, b = v * depth / 2;
    return [x + a * c - b * s, z + a * s + b * c];
  });
}

export function pointInBoundary(x, z, boundary) {
  let inside = false;
  for (let index = 0; index < boundary.length; index++) {
    const [ax, az] = boundary[index];
    const [bx, bz] = boundary[(index + 1) % boundary.length];
    if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && z >= Math.min(az, bz) && z <= Math.max(az, bz) &&
      Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) < 1e-8) return true;
    if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
  }
  return inside;
}

function overlaps(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const radius = (item, angle) => (
    item.width * Math.abs(Math.cos(item.angle - angle)) + item.depth * Math.abs(Math.sin(item.angle - angle))
  ) / 2;
  return [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2].every((angle) =>
    Math.abs(dx * Math.cos(angle) + dz * Math.sin(angle)) < radius(a, angle) + radius(b, angle) - .0001);
}

const supportTypes = new Set(['table', 'desk', 'console', 'shelf', 'drawers', 'custom']);
const ceilingMm = Math.round(interiorCeilingHeight * 1000);
const radians = degrees => degrees * Math.PI / 180;

function floorAt(x, z) {
  const room = rooms.find(room => room.surface && pointInBoundary(x / 1000, z / 1000, room.boundary));
  return Math.round(floorSurfaceHeight(room) * 1000) + 1;
}

function rotatePoint(x, z, angle) {
  const a = radians(angle);
  return [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
}

function lampFoot(item, product) {
  const [w, d] = product.size;
  const [dx, dz] = rotatePoint((product.baseOffsetX ?? 0) * item.width / w, 0, item.rotation);
  return { x: item.x + dx, z: item.z + dz, width: product.baseDiameter * item.width / w,
    depth: product.baseDiameter * item.depth / d, rotation: item.rotation };
}

function onTop(foot, host) {
  const [x, z] = rotatePoint(foot.x - host.x, foot.z - host.z, -host.rotation);
  const angle = radians(foot.rotation - host.rotation), c = Math.cos(angle), s = Math.sin(angle);
  const rx = foot.width / 2, rz = foot.depth / 2;
  if (Math.abs(x) + Math.hypot(rx * c, rz * s) > host.width / 2 ||
      Math.abs(z) + Math.hypot(rx * s, rz * c) > host.depth / 2) return false;
  if (productOf(host)?.model !== 'gladom') return true;
  // 트레이의 솟은 테두리 안에 원형 받침 전체가 놓이는지 검사한다.
  for (let i = 0; i < 32; i++) {
    const u = rx * Math.cos(i * Math.PI / 16), v = rz * Math.sin(i * Math.PI / 16);
    if (Math.hypot((x + u * c - v * s) / (host.width * .47), (z + u * s + v * c) / (host.depth * .47)) > 1) return false;
  }
  return true;
}

export function pendantDrop(item) {
  const max = Math.max(item.height, Math.min(productOf(item)?.maxDrop ?? ceilingMm, ceilingMm));
  return Math.min(max, Math.max(item.height, item.drop ?? item.height));
}

// bottom과 height는 모델 원점(슬래브 상면) 기준 mm. 평면 충돌과 3D가 같은 설치 높이를 사용한다.
export function mountingOf(item, items) {
  const product = productOf(item);
  if (product?.mount === 'ceiling') {
    const height = pendantDrop(item);
    return { bottom: ceilingMm - height, height };
  }
  let bottom = floorAt(item.x, item.z), support;
  if (product?.mount === 'surface') {
    const foot = lampFoot(item, product);
    for (const host of items) {
      if (!supportTypes.has(host.type) || !onTop(foot, host)) continue;
      const topRatio = productOf(host)?.model === 'gladom' ? .501 / .530 : 1;
      const top = floorAt(host.x, host.z) + host.height * topRatio;
      if (top > bottom) { support = host; bottom = top; }
    }
  }
  return { bottom, height: item.height, support };
}

export function patchFurniture(items, id, patch) {
  const before = items.find(item => item.id === id);
  if (!before || Object.entries(patch).every(([key, value]) => before[key] === value)) return items;
  const after = { ...before, ...patch };
  const movesTop = supportTypes.has(before.type) && ['x', 'z', 'width', 'depth', 'rotation'].some(key => before[key] !== after[key]);
  return items.map(item => {
    if (item === before) return after;
    const product = productOf(item);
    if (!movesTop || product?.mount !== 'surface' || mountingOf(item, items).support !== before) return item;
    const foot = lampFoot(item, product);
    const [u, v] = rotatePoint(foot.x - before.x, foot.z - before.z, -before.rotation);
    const [dx, dz] = rotatePoint(u * after.width / before.width, v * after.depth / before.depth, after.rotation);
    const rotation = (item.rotation + after.rotation - before.rotation + 360) % 360;
    const [ox, oz] = rotatePoint((product.baseOffsetX ?? 0) * item.width / product.size[0], 0, rotation);
    const bound = (n, axis) => Math.max(limits[axis][0], Math.min(limits[axis][1], Math.round(n)));
    return { ...item, rotation, x: bound(after.x + dx - ox, 'x'), z: bound(after.z + dz - oz, 'z') };
  });
}

export function planOrder(items) {
  const layer = item => productOf(item)?.mount === 'ceiling' ? 2 : item.type === 'lamp' ? 1 : 0;
  return [...items].sort((a, b) => layer(a) - layer(b));
}

export function placementWarnings(item, items) {
  const footprint = toFootprint(item);
  const mount = mountingOf(item, items);
  const warnings = [];
  if (!corners(footprint).every(([x, z]) => pointInBoundary(x, z, unitInteriorBoundary))) warnings.push('가구가 실내 경계를 벗어났어요.');
  if (architecture.some((wall) => overlaps(footprint, wall))) warnings.push('가구가 벽 또는 창호와 겹쳐요.');
  if (fixedObstacles.some((fixture) => mount.bottom < (fixture.top ?? Infinity) && overlaps(footprint, fixture))) warnings.push('고정 가구, 욕실 기구 또는 창호와 겹쳐요.');
  if (overlaps(footprint, cabinetOpening) && mount.bottom + mount.height - floorAt(item.x, item.z) > fridgeBaySize[2]) warnings.push('냉장고 자리 위 상부장과 겹쳐요.');
  if (doorObstacles.some(opening => mount.bottom < opening.top && overlaps(footprint, opening))) warnings.push('가구가 출입구 또는 열린 문을 가려요.');
  if (items.some(other => {
    if (other.id === item.id || other.id === mount.support?.id || !overlaps(footprint, toFootprint(other))) return false;
    const otherMount = mountingOf(other, items);
    return otherMount.support?.id !== item.id && mount.bottom < otherMount.bottom + otherMount.height - .1 &&
      otherMount.bottom < mount.bottom + mount.height - .1;
  })) warnings.push('다른 가구와 겹쳐요.');
  if (mount.support && mount.bottom + mount.height > ceilingMm) warnings.push('조명이 천장 위로 올라가요.');
  return warnings;
}

export function addFurniture(productId, roomId, items, copy, selectedId) {
  const room = rooms.find(({ id }) => id === roomId);
  // 주방에 새 가구를 놓을 때는 조리대 앞 통로를 비우고 식당 쪽에서 시작합니다.
  const [x, z] = roomId === 'kitchen' ? [4.55, 8.96] : viewpoints[room.id];
  const id = crypto.randomUUID();
  const origin = copy
    ? { ...copy, id, name: `${copy.name.slice(0, 43)} 복사`, x: Math.min(copy.x + 150, limits.x[1]), z: Math.min(copy.z + 150, limits.z[1]) }
    : createItem(id, productId, Math.round(x * 1000), Math.round(z * 1000));
  const product = productOf(origin);
  if (!copy && product?.mount === 'surface') {
    const hosts = items.filter(host => supportTypes.has(host.type) && pointInBoundary(host.x / 1000, host.z / 1000, room.boundary));
    const rank = host => host.id === selectedId ? -1 : Math.hypot(host.x - origin.x, host.z - origin.z);
    for (const host of hosts.sort((a, b) => rank(a) - rank(b))) {
      for (const [u, v] of [[0, 0], [-.24, 0], [.24, 0], [0, -.24], [0, .24]]) {
        const [dx, dz] = rotatePoint(host.width * u - (product.baseOffsetX ?? 0), host.depth * v, host.rotation);
        const item = { ...origin, x: Math.round(host.x + dx), z: Math.round(host.z + dz), rotation: host.rotation };
        if (mountingOf(item, items).support === host && !placementWarnings(item, items).length) return item;
      }
    }
  }
  if (!copy && origin.type === 'fridge' && roomId === 'kitchen') {
    const atBay = { ...origin, ...fridgeBayPose(origin.depth) };
    if (placementWarnings(atBay, items).length === 0) return atBay;
  }
  const offsets = [0, 250, -250, 500, -500, 750, -750, 1000, -1000, 1500, -1500, 2000, -2000];
  for (const dz of offsets) {
    for (const dx of offsets) {
      const item = { ...origin, x: origin.x + dx, z: origin.z + dz };
      if (corners(toFootprint(item)).every(([px, pz]) => pointInBoundary(px, pz, room.boundary)) &&
        placementWarnings(item, items).length === 0) return item;
    }
  }
  return origin;
}

export function canStandAt(x, z, items, headHeight = 1.74) {
  const body = { x, z, width: .32, depth: .32, angle: 0 };
  return corners(body).every(([px, pz]) => pointInBoundary(px, pz, unitInteriorBoundary)) &&
    !walkingObstacles.some((obstacle) => overlaps(body, obstacle)) &&
    !items.some((item) => overlaps(body, toFootprint(item)) && mountingOf(item, items).bottom < headHeight * 1000);
}

export function itemContains(item, x, z) {
  const box = toFootprint(item);
  const c = Math.cos(box.angle), s = Math.sin(box.angle);
  const dx = x - box.x, dz = z - box.z;
  return Math.abs(dx * c + dz * s) <= box.width / 2 && Math.abs(-dx * s + dz * c) <= box.depth / 2;
}

const layoutKey = 'forest-plan.84b.studio.v1';

export function loadLayout() {
  const saved = localStorage.getItem(layoutKey);
  if (saved === null) return exampleLayout;
  const items = JSON.parse(saved);
  if (!Array.isArray(items) || !items.every((item) => item && typeof item.id === 'string' &&
    typeof item.name === 'string' && Object.hasOwn(furnishingTypes, item.type) &&
    (item.type !== 'lamp' || ((item.lightOn === undefined || typeof item.lightOn === 'boolean') &&
      (item.drop === undefined || (Number.isInteger(item.drop) && item.drop > 0 && item.drop <= ceilingMm)))) &&
    Object.entries(limits).every(([key, [min, max]]) => Number.isInteger(item[key]) && item[key] >= min && item[key] <= max))) {
    throw new Error('배치 파일의 형식이 올바르지 않습니다.');
  }
  return items;
}

export function saveLayout(items) {
  localStorage.setItem(layoutKey, JSON.stringify(items));
}
