import {
  balconyDoor, balconyDoorFrameWidth, balconyDoorPanels, balconyPanelFootprint, bathrooms, bathServiceBoundary, bedroom2Dressing, corridorPantry, dishwasherBay, dishwasherBayPose, doorFootprint, doorLeaves, doorOpeningHeight, doors, entryPantry, facadeOpenings, floorSurfaceHeight,
  fridgeBayPose, fridgeBaySize, interiorCeilingHeight, interiorWalls, kitchenBaseSections, kitchenWorktop, perimeterWalls, powderVanity, primaryDressing,
  refrigeratorCabinet, rooms, shoeCabinet, showerScreenLayout, storageLayouts, unitInteriorBoundary, utilityWasher,
} from '../floorPlan84b.js';
import { fridgeSetId } from './bespokeColumns.js';
import { customSize, furnishingTypes, modelPatch, productDimensions, productOf } from './productCatalog.js';

export const limits = {
  width: [50, 6000], depth: [50, 6000], height: [50, Math.round(interiorCeilingHeight * 1000)],
  x: [-1000, 11500], z: [-1000, 16500], rotation: [0, 359],
};

const rugHeightRange = [1, limits.height[1]];
export function itemRange(type, key) {
  return type === 'rug' && key === 'height' ? rugHeightRange : limits[key];
}

export const viewpoints = {
  living: [4.54, 10.91, 139, -9], kitchen: [7.36, 9.26, 99, -7], 'bedroom-1': [3.05, 11.54, 235, -8],
  'bedroom-2': [5.75, 5.50, 37], 'bedroom-3': [4.29, 2.60, 59, -9], entry: [2.56, 6.20, 12, 3],
  corridor: [4.46, 6, 180], [entryPantry.id]: [2.24, 6.75, 104, -9], [corridorPantry.id]: [5.22, 7.23, 48, -12],
  [primaryDressing.id]: [primaryDressing.center[0], 9.035, 0, -15], [bedroom2Dressing.id]: [bedroom2Dressing.center[0], 6.38, 180, -12],
  powder: [1.91, 10.12, 282, -20], 'shared-bath': [3.65, 4.16, 291, -16], 'primary-bath': [2.115, 9.80, 69, -29],
  utility: [8.95, 7.50, 44, -20], balcony: [2.85, 14.66, 180], 'outdoor-unit': [.82, 14.72, 180],
};

function createItem(id, productId, x, z, rotation = 0) {
  const item = productId ? modelPatch(productId) : { type: 'custom', name: furnishingTypes.custom.name, ...productDimensions(customSize) };
  return { id, ...item, x, z, rotation };
}

export const fridgeBayRect = refrigeratorCabinet.opening;
export { fridgeBayPose, fridgeBaySize };

const fridgeExample = createItem('example-fridge', fridgeSetId, 0, 0);
const dishwasher = modelPatch(dishwasherBay.productId);
const defaultDishwasher = { id: 'example-dishwasher', ...dishwasher, ...dishwasherBayPose(dishwasher.depth) };
const defaultWasher = { id: 'example-washer', ...modelPatch(utilityWasher.productId), ...utilityWasher.pose };
const stenared = modelPatch('604.678.87');
const [peninsulaEnd, peninsulaBack, , peninsulaFront] = kitchenWorktop.sections[2];
const diningTable = {
  id: 'example-table', ...stenared, rotation: 0,
  x: Math.round(peninsulaEnd * 1000 - stenared.width / 2), z: Math.round((peninsulaBack + peninsulaFront) * 500),
};
const diningChairs = [
  createItem('example-dining-chair-1', '804.572.36', diningTable.x - 340, diningTable.z - 645),
  createItem('example-dining-chair-2', '804.572.36', diningTable.x - 340, diningTable.z + 645, 180),
  createItem('example-dining-chair-3', '804.572.36', diningTable.x - stenared.width / 2 - 270, diningTable.z, 270),
  createItem('example-dining-chair-4', '804.572.36', diningTable.x + 340, diningTable.z + 645, 180),
];
const diningPendant = createItem('example-pendant', '1053010A', diningTable.x, diningTable.z);
export const exampleLayout = [
  createItem('example-sofa', '694.828.31', 4610, 12850, 270),
  createItem('example-console', '902.945.26', 7970, 12850, 90),
  createItem('example-coffee', '704.499.06', 6080, 12900, 90),
  diningTable,
  createItem('example-bed', '890.052.64', 1490, 12560),
  createItem('example-desk', '803.542.76', 7120, 2650, 180),
  { ...fridgeExample, ...fridgeBayPose(fridgeExample.depth, true) },
  defaultDishwasher,
  defaultWasher,
  ...diningChairs,
  createItem('example-side-table', '004.119.97', 4610, 11390),
  createItem('example-nessino', '0039070A', 4610, 11390),
  createItem('example-reading-chair', '192.407.88', 7420, 14300, 116),
  createItem('example-reading-light', '1640W10APP', 8130, 14060),
  createItem('example-study-chair', '804.572.36', 7290, 2090),
  createItem('example-study-drawers', '404.735.49', 6380, 2610, 180),
  createItem('example-bookcase', '005.220.47', 5030, 310),
  createItem('example-shelf', '703.518.86', 5720, 3470),
  createItem('example-task-light', 'A011800', 6850, 2550),
  diningPendant,
];

// 서재형 거실: 서쪽 벽(침실 1 쪽)에 2단 칼락스 두 개를 눕혀 길게 두고 그 위에 스피커와 기대어 둔 액자를 올린다.
// 소파는 책장을 바라보고, 독서 의자는 커피테이블 남쪽 창가에서 소파와 마주 본다.
// 의자 옆 리딩 램프는 갓이 의자 팔걸이 쪽(북쪽)으로 뻗고, 남서쪽 창가 모서리에 올리브나무를 둔다.
// 스피커는 뒷모서리가 벽에 닿지 않는 범위에서 소파 쪽으로 15° 돌려 둔다.
const libraryLiving = [
  ['library-shelf-1', '603.958.76', 4155, 12360, 270],
  ['library-shelf-2', '603.958.76', 4155, 13840, 270],
  ['library-rug', 'library-rug', 5900, 13000, 90],
  ['library-speaker-left', 'LS50META', 4170, 11850, 285],
  ['library-speaker-right', 'LS50META', 4170, 14150, 255],
  ['library-sofa', 'library-sofa', 7015, 13000, 90],
  ['library-table', 'library-table', 5790, 13000, 90],
  ['library-side-table', '004.119.97', 7000, 11550],
  ['library-table-lamp', '0039070A', 7000, 11550],
  ['library-art-large', 'library-art-large', 4000, 12700, 270],
  ['library-art-small', 'library-art-small', 3995, 13450, 270],
  ['library-lounge', 'library-lounge', 5800, 14300, 180],
  ['library-reading-lamp', 'library-reading-lamp', 6350, 14470, 270],
  ['library-olive', 'library-olive', 4750, 14700],
];

export const presets = {
  library: {
    name: '서재형 거실', room: 'living',
    summary: 'TV 없이 책장 벽, 북쉘프 스피커, 책장을 바라보는 가죽 소파와 창가 독서 의자로 꾸민 거실',
    palette: [['벽', '#ece6da'], ['오크', '#b38b5f'], ['월넛', '#5f4130'], ['코냑', '#8b5330'], ['울', '#cdbd9f']],
    items: libraryLiving,
    // 소파 뒤 창가 통로에서 소파 너머 책장 벽과 스피커를 바라본다.
    viewpoint: [7.95, 12.3, 252, -10], marker: 'library-sofa',
  },
};

// 프리셋 대표 가구가 그 방에 있으면 프리셋의 1인칭 시작 시점을 쓴다.
export function startViewpoint(roomId, items) {
  if (roomId === 'kitchen' && items.some(item => item.productId === stenared.productId &&
    item.x === diningTable.x && item.z === diningTable.z)) return [4.78, 9.02, 114, -15];
  const preset = Object.values(presets).find(({ room, marker }) => room === roomId && items.some(item =>
    item.productId === marker && pointInBoundary(item.x / 1000, item.z / 1000, rooms.find(({ id }) => id === room).boundary)));
  return preset?.viewpoint ?? viewpoints[roomId];
}

const livingRoom = rooms.find(room => room.id === 'living');
const kitchenRoom = rooms.find(room => room.id === 'kitchen');

// 조리대에 붙인 식탁의 거실 쪽 의자도 식당에 속한다. 의자를 떼어 옮기면 새 방의 가구가 된다.
export function furnitureRoom(item, items) {
  const room = rooms.find(space => pointInBoundary(item.x / 1000, item.z / 1000, space.boundary));
  if (room !== livingRoom || item.type !== 'chair') return room;
  const chair = toFootprint(item);
  const atKitchenTable = items.some(table => table.productId === stenared.productId &&
    pointInBoundary(table.x / 1000, table.z / 1000, kitchenRoom.boundary) &&
    overlaps(chair, toFootprint({ ...table, width: table.width + 200, depth: table.depth + 200 })));
  return atKitchenTable ? kitchenRoom : room;
}

export function presetFurniture(preset) {
  return preset.items.map(([id, productId, x, z, rotation]) => createItem(id, productId, x, z, rotation));
}

// 거실 안에 놓인 가구만 프리셋으로 바꾸고 다른 방의 배치는 그대로 둔다.
export function applyPreset(items, key) {
  const preset = presets[key];
  const room = rooms.find(({ id }) => id === preset.room) ?? livingRoom;
  const kept = items.filter(item => furnitureRoom(item, items) !== room);
  return [...kept, ...presetFurniture(preset).map(item => ({ ...item, id: `${item.id}-${crypto.randomUUID().slice(0, 8)}` }))];
}

export const fixedFixtures = [
  ...refrigeratorCabinet.endPanels, refrigeratorCabinet.storage, refrigeratorCabinet.backPanel,
  ...kitchenBaseSections,
];

const asFootprint = ([x1, z1, x2, z2]) => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, width: x2 - x1, depth: z2 - z1, angle: 0 });
const vanityCounter = asFootprint(powderVanity.counter);
const vanitySupport = {
  id: 'powder-vanity', name: '화장대', type: 'desk', rotation: 0,
  x: Math.round(vanityCounter.x * 1000), z: Math.round(vanityCounter.z * 1000),
  width: Math.round(vanityCounter.width * 1000), depth: Math.round(vanityCounter.depth * 1000),
  height: Math.round((powderVanity.top - floorSurfaceHeight()) * 1000),
};
function toFootprint(item) {
  const { x, z, width, depth, rotation } = item;
  return { x: x / 1000, z: z / 1000, width: width / 1000, depth: depth / 1000, angle: rotation * Math.PI / 180,
    radius: productOf(item)?.shape === 'round' ? width / 2000 : undefined };
}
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
  asFootprint(shoeCabinet.rect),
  { ...vanityCounter, top: powderVanity.top * 1000 },
  { ...asFootprint(powderVanity.shelves), bottom: powderVanity.top * 1000, top: powderVanity.upperTop * 1000 },
  { ...asFootprint(powderVanity.mirror), bottom: powderVanity.mirrorBottom * 1000, top: powderVanity.upperTop * 1000 },
  ...fixedFixtures.map(rect => ({ ...asFootprint(rect), top: kitchenBaseSections.includes(rect) ? 910 : Infinity })),
  { ...asFootprint(dishwasherBay.opening), bottom: dishwasherBay.openingTop * 1000, top: 910 }, ...bathFixtures,
  asFootprint([...bathServiceBoundary[0], ...bathServiceBoundary[2]]),
];
const [balconyLeft, balconyFront, balconyRight, balconyBack] = balconyDoor;
const [fixedBalconyPanel, slidingBalconyPanel] = balconyDoorPanels;
const cabinetOpening = asFootprint(fridgeBayRect);
const doorTop = door => Math.round(doorOpeningHeight(door) * 1000);
const thresholdObstacles = doors.map(door => ({ ...asFootprint(door.rect), top: doorTop(door) }));
const leafObstacles = doors.flatMap(door => doorLeaves(door).map(leaf => ({
  ...doorFootprint(leaf, leaf.openAngle), top: doorTop(door),
})));
const doorObstacles = [...thresholdObstacles, ...leafObstacles];
const shelfParts = storageLayouts.flatMap(rack => rack.parts);
const shelfRuns = storageLayouts.flatMap(rack => rack.runs);
const placementObstacles = [...fixedObstacles, asFootprint(balconyDoor), ...shelfParts.map(({ rect, bottom, top }) =>
  ({ ...asFootprint(rect), bottom: bottom * 1000, top: top * 1000 }))];
const walkingObstacles = [...architecture, ...fixedObstacles, ...shelfRuns.map(({ rect }) => asFootprint(rect)),
  asFootprint([balconyLeft, balconyFront, balconyLeft + balconyDoorFrameWidth, balconyBack]),
  asFootprint([balconyRight - balconyDoorFrameWidth, balconyFront, balconyRight, balconyBack]),
  balconyPanelFootprint(fixedBalconyPanel),
];
const defaultDoorFootprints = [...leafObstacles, balconyPanelFootprint(slidingBalconyPanel)];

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

function fitsBoundary(foot, boundary) {
  if (!foot.radius) return corners(foot).every(([x, z]) => pointInBoundary(x, z, boundary));
  if (!pointInBoundary(foot.x, foot.z, boundary)) return false;
  return boundary.every(([ax, az], i) => {
    const [bx, bz] = boundary[(i + 1) % boundary.length], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((foot.x - ax) * dx + (foot.z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(foot.x - ax - t * dx, foot.z - az - t * dz) >= foot.radius - .0001;
  });
}

function overlaps(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  if (a.radius || b.radius) {
    if (a.radius && b.radius) return Math.hypot(dx, dz) < a.radius + b.radius - .0001;
    const disc = a.radius ? a : b, box = a.radius ? b : a;
    const c = Math.cos(box.angle), s = Math.sin(box.angle);
    const x = Math.max(0, Math.abs(dx * c + dz * s) - box.width / 2);
    const z = Math.max(0, Math.abs(-dx * s + dz * c) - box.depth / 2);
    return Math.hypot(x, z) < disc.radius - .0001;
  }
  const radius = (item, angle) => (
    item.width * Math.abs(Math.cos(item.angle - angle)) + item.depth * Math.abs(Math.sin(item.angle - angle))
  ) / 2;
  return [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2].every((angle) =>
    Math.abs(dx * Math.cos(angle) + dz * Math.sin(angle)) < radius(a, angle) + radius(b, angle) - .0001);
}

const floorCovering = item => item.type === 'rug';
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

function footOffset(item, product, rotation) {
  const [w, d] = product.size;
  return rotatePoint((product.baseOffsetX ?? 0) * item.width / w, (product.baseOffsetZ ?? 0) * item.depth / d, rotation);
}

export function lampSizePatch(item, productId) {
  const current = productOf(item), patch = modelPatch(productId), next = productOf(patch);
  const [oldX, oldZ] = footOffset(item, current, item.rotation);
  const [newX, newZ] = footOffset(patch, next, item.rotation);
  const suffix = item.name.slice(current.name.length);
  const name = item.name.startsWith(current.name) && /^( 복사)*$/.test(suffix) ? next.name + suffix : item.name;
  // Keep the support at the same millimetre on the plan, including after repeated size changes.
  const anchor = (axis, before, after) =>
    Math.max(limits[axis][0], Math.min(limits[axis][1], item[axis] + Math.round(before) - Math.round(after)));
  return { ...patch, name, x: anchor('x', oldX, newX), z: anchor('z', oldZ, newZ) };
}

export { lampSizePatch as tizioSizePatch };

// 후면 단자가 돌출된 스피커는 상판과 닿는 캐비닛 바닥으로 지지 여부를 판단한다.
function lampFoot(item, product) {
  const [w, d] = product.size;
  const [dx, dz] = footOffset(item, product, item.rotation);
  const [bw, bd] = product.baseDiameter ? [product.baseDiameter, product.baseDiameter] : product.cabinet ?? product.size;
  return { x: item.x + dx, z: item.z + dz, width: bw * item.width / w, depth: bd * item.depth / d,
    rotation: item.rotation, rectangularCabinet: Boolean(product.cabinet && !product.baseDiameter) };
}

function onTop(foot, host) {
  const [x, z] = rotatePoint(foot.x - host.x, foot.z - host.z, -host.rotation);
  const angle = radians(foot.rotation - host.rotation), c = Math.cos(angle), s = Math.sin(angle);
  const tray = productOf(host)?.model === 'gladom';
  if (foot.rectangularCabinet) {
    return corners({ ...foot, x, z, angle }).every(([u, v]) => tray
      ? Math.hypot(u / (host.width * .47), v / (host.depth * .47)) <= 1
      : Math.abs(u) <= host.width / 2 && Math.abs(v) <= host.depth / 2);
  }
  const rx = foot.width / 2, rz = foot.depth / 2;
  if (Math.abs(x) + Math.hypot(rx * c, rz * s) > host.width / 2 ||
      Math.abs(z) + Math.hypot(rx * s, rz * c) > host.depth / 2) return false;
  if (!tray) return true;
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
    for (const host of [...items, vanitySupport]) {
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
  if (!before) return items;
  if ((patch.width !== undefined || patch.depth !== undefined) && productOf({ ...before, ...patch })?.shape === 'round') {
    const diameter = patch.width ?? patch.depth;
    patch = { ...patch, width: diameter, depth: diameter };
  }
  if (Object.entries(patch).every(([key, value]) => before[key] === value)) return items;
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
    const [ox, oz] = footOffset(item, product, rotation);
    const bound = (n, axis) => Math.max(limits[axis][0], Math.min(limits[axis][1], Math.round(n)));
    return { ...item, rotation, x: bound(after.x + dx - ox, 'x'), z: bound(after.z + dz - oz, 'z') };
  });
}

export function planOrder(items) {
  const layer = item => productOf(item)?.mount === 'ceiling' ? 2 : item.type === 'lamp' || productOf(item)?.mount === 'surface' ? 1 : floorCovering(item) ? -1 : 0;
  return [...items].sort((a, b) => layer(a) - layer(b));
}

export function placementWarnings(item, items) {
  const footprint = toFootprint(item);
  const mount = mountingOf(item, items);
  const warnings = [];
  if (!fitsBoundary(footprint, unitInteriorBoundary)) warnings.push('가구가 실내 경계를 벗어났어요.');
  if (architecture.some((wall) => overlaps(footprint, wall))) warnings.push('가구가 벽 또는 창호와 겹쳐요.');
  if (placementObstacles.some(fixture => mount.bottom < (fixture.top ?? Infinity) &&
    mount.bottom + mount.height > (fixture.bottom ?? -Infinity) && overlaps(footprint, fixture))) warnings.push('고정 가구, 욕실 기구 또는 창호와 겹쳐요.');
  if (overlaps(footprint, cabinetOpening) && mount.bottom + mount.height - floorAt(item.x, item.z) > fridgeBaySize[2]) warnings.push('냉장고 자리 위 상부장과 겹쳐요.');
  if (!floorCovering(item) && doorObstacles.some(opening => mount.bottom < opening.top && overlaps(footprint, opening))) warnings.push('가구가 출입구 또는 열린 문을 가려요.');
  if (!floorCovering(item) && items.some(other => {
    if (other.id === item.id || floorCovering(other) || other.id === mount.support?.id || !overlaps(footprint, toFootprint(other))) return false;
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
    const hosts = [...items, vanitySupport].filter(host => supportTypes.has(host.type) && pointInBoundary(host.x / 1000, host.z / 1000, room.boundary));
    const rank = host => host.id === selectedId ? -1 : Math.hypot(host.x - origin.x, host.z - origin.z);
    for (const host of hosts.sort((a, b) => rank(a) - rank(b))) {
      for (const [u, v] of [[0, 0], [-.24, 0], [.24, 0], [0, -.24], [0, .24]]) {
        const [dx, dz] = rotatePoint(host.width * u - (product.baseOffsetX ?? 0), host.depth * v - (product.baseOffsetZ ?? 0), host.rotation);
        const item = { ...origin, x: Math.round(host.x + dx), z: Math.round(host.z + dz), rotation: host.rotation };
        if (mountingOf(item, items).support === host && !placementWarnings(item, items).length) return item;
      }
    }
  }
  if (!copy) {
    let pose;
    if (origin.productId === stenared.productId && roomId === 'kitchen') pose = { x: diningTable.x, z: diningTable.z, rotation: 0 };
    if (origin.type === 'dishwasher') pose = dishwasherBayPose(origin.depth);
    if (origin.type === 'fridge' && roomId === 'kitchen') pose = fridgeBayPose(origin.depth, origin.productId === fridgeSetId);
    if (origin.type === 'laundry' && roomId === 'utility') pose = utilityWasher.pose;
    if (pose) {
      const atBay = { ...origin, ...pose };
      if (!placementWarnings(atBay, items).length) return atBay;
    }
  }
  return findFreePosition(origin, room, items);
}

function findFreePosition(origin, room, items) {
  const offsets = [0, 250, -250, 500, -500, 750, -750, 1000, -1000, 1500, -1500, 2000, -2000];
  for (const dz of offsets) {
    for (const dx of offsets) {
      const item = { ...origin, x: origin.x + dx, z: origin.z + dz };
      if (fitsBoundary(toFootprint(item), room.boundary) &&
        placementWarnings(item, items).length === 0) return item;
    }
  }
  return origin;
}

export function speakerStandPatch(item, items, standOn) {
  const current = productOf(item), next = productOf({ ...item, standOn });
  const [min, max] = limits.height;
  const height = Math.max(min, Math.min(max, Math.round(item.height * next.size[2] / current.size[2])));
  const patch = { standOn, height };
  const support = standOn && mountingOf(item, items).support;
  if (support) {
    const room = furnitureRoom(item, items);
    if (room) {
      const { x, z } = findFreePosition({ ...item, ...patch }, room, items);
      return { ...patch, x, z };
    }
  }
  return patch;
}

const walkingBody = (x, z) => ({ x, z, width: .32, depth: .32, angle: 0 });

export function doorBlocksWalker(footprint, x, z) {
  return overlaps(walkingBody(x, z), footprint);
}

export function canStandAt(x, z, items, headHeight = 1.74, doorFootprints = defaultDoorFootprints) {
  const body = walkingBody(x, z);
  return corners(body).every(([px, pz]) => pointInBoundary(px, pz, unitInteriorBoundary)) &&
    !walkingObstacles.some((obstacle) => overlaps(body, obstacle)) &&
    !doorFootprints.some((footprint) => overlaps(body, footprint)) &&
    !items.some((item) => !floorCovering(item) && overlaps(body, toFootprint(item)) && mountingOf(item, items).bottom < headHeight * 1000);
}

export function itemContains(item, x, z) {
  const box = toFootprint(item);
  if (box.radius) return Math.hypot(x - box.x, z - box.z) <= box.radius;
  const c = Math.cos(box.angle), s = Math.sin(box.angle);
  const dx = x - box.x, dz = z - box.z;
  return Math.abs(dx * c + dz * s) <= box.width / 2 && Math.abs(-dx * s + dz * c) <= box.depth / 2;
}

const layoutKey = 'forest-plan.84b.studio.v3';

// 저장된 가구 목록이 편집기가 다룰 수 있는 형식인지 검사한다. 배치안 저장소도 같은 검사를 쓴다.
export function validateItems(items) {
  if (!Array.isArray(items) || !items.every((item) => item && typeof item.id === 'string' &&
    typeof item.name === 'string' && Object.hasOwn(furnishingTypes, item.type) &&
    (!productOf(item)?.removableGrille || item.grilleOn === undefined || typeof item.grilleOn === 'boolean') &&
    (!productOf(item)?.stand || item.standOn === undefined || typeof item.standOn === 'boolean') &&
    (item.type !== 'lamp' || ((item.lightOn === undefined || typeof item.lightOn === 'boolean') &&
      (item.drop === undefined || (Number.isInteger(item.drop) && item.drop > 0 && item.drop <= ceilingMm)))) &&
    Object.keys(limits).every(key => {
      const [min, max] = itemRange(item.type, key);
      return Number.isInteger(item[key]) && item[key] >= min && item[key] <= max;
    }))) {
    throw new Error('배치 파일의 형식이 올바르지 않습니다.');
  }
  return items.map(item => productOf(item)?.shape === 'round' && item.depth !== item.width ? { ...item, depth: item.width } : item);
}

const formerDiningPlaces = [
  [diningChairs[0], 5070, 8950, 0], [diningChairs[1], 5070, 10290, 180],
  [diningChairs[2], 5750, 8950, 0], [diningChairs[3], 5750, 10290, 180], [diningPendant, 5410, 9620, 0],
];

export function restoreSavedItems(value) {
  const items = validateItems(value);
  const old = items.find(item => item.id === diningTable.id && item.type === 'table' && item.productId === '803.657.17');
  if (!old) return items;
  const name = old.name === productOf(old).name ? diningTable.name : old.name;
  // 상판 위 소품은 따라가고, 예전 자리에 있던 의자·펜던트만 식탁 주위로 옮긴다.
  return patchFurniture(items, old.id, { ...diningTable, name }).map(item => {
    const place = formerDiningPlaces.find(([next, x, z]) =>
      item.id === next.id && item.productId === next.productId && item.x === x && item.z === z);
    if (!place) return item;
    const [next, , , oldRotation] = place;
    return { ...item, x: next.x, z: next.z, rotation: (item.rotation + next.rotation - oldRotation + 360) % 360 };
  });
}

export function loadLayout() {
  const current = localStorage.getItem(layoutKey);
  const v2 = current === null ? localStorage.getItem('forest-plan.84b.studio.v2') : null;
  const saved = current ?? v2 ?? localStorage.getItem('forest-plan.84b.studio.v1');
  if (saved === null) return exampleLayout;
  const items = restoreSavedItems(JSON.parse(saved));
  if (current !== null) return items;
  const withAvailableId = item => ({ ...item, id: items.some(other => other.id === item.id) ? crypto.randomUUID() : item.id });
  const laundry = items.filter(item => item.type === 'laundry');
  const addWasher = items.length > 0 && laundry.length === 0;
  if (v2 === null && !items.some(item => productOf(item) && item.productId === dishwasherBay.productId)) {
    items.push(withAvailableId(defaultDishwasher));
  }
  if (addWasher) {
    const washer = withAvailableId(defaultWasher);
    if (!placementWarnings(washer, items).length) items.push(washer);
  } else if (laundry.length === 1 && laundry[0].productId === 'WH90F2522AAHS') {
    const [washer] = laundry;
    washer.productId = utilityWasher.productId;
    if (washer.name === '비스포크 AI 원바디 25/22kg') washer.name = defaultWasher.name;
  }
  return items;
}

export function saveLayout(items) {
  localStorage.setItem(layoutKey, JSON.stringify(items));
}
