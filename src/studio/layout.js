import {
  balconyDoor, balconyDoorFrameWidth, balconyDoorPanels, balconyPanelFootprint, bathrooms, bathServiceBoundary, bedroom2Dressing, corridorPantry, dishwasherBay, dishwasherBayPose, doorFootprint, doorLeaves, doorOpeningHeight, doors, entryPantry, facadeOpenings, floorSurfaceHeight,
  fridgeBayPose, fridgeBaySize, interiorCeilingHeight, interiorWalls, kitchenBaseSections, kitchenWorktop, perimeterWalls, powderVanity, primaryDressing,
  refrigeratorCabinet, rooms, shoeCabinet, showerScreenLayout, storageLayouts, unitInteriorBoundary, utilityWasher,
} from '../floorPlan84b.js';
import { roomWallEdges } from '../roomWallFaces.js';
import { fridgeSetId } from './bespokeColumns.js';
import { customSize, furnishingTypes, modelPatch, productDimensions, productOf } from './productCatalog.js';
import defaultLayout from './defaultLayout.json' with { type: 'json' };

export { defaultLayout };

const defaultShelfSets = new Map(defaultLayout.filter(item => item.shelfSet).map(item => [item.id, item.shelfSet]));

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

const livingRoom = rooms.find(room => room.id === 'living');
const artWall = roomWallEdges(livingRoom).find(edge => edge.finish === 'art');
const wallStart = Math.round(artWall.start * 1000), wallEnd = Math.round(artWall.end * 1000);
const wallHeight = Math.round((interiorCeilingHeight - floorSurfaceHeight(livingRoom)) * 1000);

function artWallPose({ width, depth }, z = (wallStart + wallEnd) / 2) {
  // +Z is the front of the frame. Turn it into the room and clear the 1.5 mm tile finish.
  return { x: Math.round(artWall.fixed * 1000 + 2 + depth / 2), rotation: 270,
    z: Math.round(Math.max(Math.ceil(wallStart + width / 2), Math.min(Math.floor(wallEnd - width / 2), z))) };
}

export function wallCenterRange({ height }) {
  return [Math.ceil(height / 2), Math.floor(wallHeight - height / 2)];
}

export function wallCenterHeight(item) {
  const [min, max] = wallCenterRange(item);
  return Math.max(min, Math.min(max, item.centerHeight ?? productOf(item).centerHeight));
}

const livingSofa = createItem('example-sofa', '694.828.31', 4610, 12850, 270);
const monet = modelPatch('W1276');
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
  livingSofa,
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
  { id: 'example-monet-w1276', ...monet, ...artWallPose(monet, livingSofa.z) },
];

export function startViewpoint(roomId, items, selectedId) {
  if (roomId === 'living' && selectedId) {
    const frame = items.find(item => item.id === selectedId && productOf(item)?.mount === 'wall');
    if (frame) return [frame.x / 1000 + 3.1, frame.z / 1000 + .20, 274, -10];
  }
  if (roomId === 'kitchen' && items.some(item => item.productId === stenared.productId &&
    item.x === diningTable.x && item.z === diningTable.z)) return [4.78, 9.02, 114, -15];
  return viewpoints[roomId];
}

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
  const product = productOf(item);
  const box = { x: x / 1000, z: z / 1000, width: width / 1000, depth: depth / 1000, angle: rotation * Math.PI / 180 };
  if (product?.shape === 'round') box.radius = box.width / 2;
  if (product?.footprint) {
    box.parts = product.footprint.map(part => {
      const [dx, dz] = rotatePoint(part.x * box.width, part.z * box.depth, rotation);
      return { x: box.x + dx, z: box.z + dz, width: part.width * box.width, depth: part.depth * box.depth, angle: box.angle };
    });
  }
  return box;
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
  if (foot.parts) return foot.parts.every(part => fitsBoundary(part, boundary));
  if (!foot.radius) return corners(foot).every(([x, z]) => pointInBoundary(x, z, boundary));
  if (!pointInBoundary(foot.x, foot.z, boundary)) return false;
  return boundary.every(([ax, az], i) => {
    const [bx, bz] = boundary[(i + 1) % boundary.length], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((foot.x - ax) * dx + (foot.z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(foot.x - ax - t * dx, foot.z - az - t * dz) >= foot.radius - .0001;
  });
}

function overlaps(a, b) {
  if (a.parts) return a.parts.some(part => overlaps(part, b));
  if (b.parts) return b.parts.some(part => overlaps(a, part));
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
function surfaceFoot(item, product) {
  const [w, d] = product.size;
  const [dx, dz] = footOffset(item, product, item.rotation);
  const [bw, bd] = product.baseDiameter ? [product.baseDiameter, product.baseDiameter] : product.cabinet ?? product.size;
  return { x: item.x + dx, z: item.z + dz, width: bw * item.width / w, depth: bd * item.depth / d,
    rotation: item.rotation, rectangular: product.canRestOnSurface || Boolean(product.cabinet && !product.baseDiameter) };
}

function insideCapsule(x, z, width, depth, product) {
  const radiusX = width * product.size[1] / (2 * product.size[0]);
  const endX = Math.max(0, Math.abs(x) - (width / 2 - radiusX));
  return Math.hypot(endX / radiusX, 2 * z / depth) <= 1 + 1e-10;
}

function onTop(foot, host) {
  const [x, z] = rotatePoint(foot.x - host.x, foot.z - host.z, -host.rotation);
  const angle = radians(foot.rotation - host.rotation), c = Math.cos(angle), s = Math.sin(angle);
  const product = productOf(host), tray = product?.model === 'gladom';
  const onSurface = (u, v) => {
    if (product?.shape === 'capsule') return insideCapsule(u, v, host.width, host.depth, product);
    if (tray) return Math.hypot(u / (host.width * .47), v / (host.depth * .47)) <= 1;
    return Math.abs(u) <= host.width / 2 && Math.abs(v) <= host.depth / 2;
  };
  if (foot.rectangular) {
    return corners({ ...foot, x, z, angle }).every(([u, v]) => onSurface(u, v));
  }
  const rx = foot.width / 2, rz = foot.depth / 2;
  if (Math.abs(x) + Math.hypot(rx * c, rz * s) > host.width / 2 ||
      Math.abs(z) + Math.hypot(rx * s, rz * c) > host.depth / 2) return false;
  if (!tray && product?.shape !== 'capsule') return true;
  for (let i = 0; i < 32; i++) {
    const u = rx * Math.cos(i * Math.PI / 16), v = rz * Math.sin(i * Math.PI / 16);
    if (!onSurface(x + u * c - v * s, z + u * s + v * c)) return false;
  }
  return true;
}

export function pendantDrop(item) {
  const max = Math.max(item.height, Math.min(productOf(item)?.maxDrop ?? ceilingMm, ceilingMm));
  return Math.min(max, Math.max(item.height, item.drop ?? item.height));
}

function supportTop(host) {
  const topRatio = productOf(host)?.model === 'gladom' ? .501 / .530 : 1;
  return floorAt(host.x, host.z) + host.height * topRatio;
}

// bottom과 height는 모델 원점(슬래브 상면) 기준 mm. 평면 충돌과 3D가 같은 설치 높이를 사용한다.
export function mountingOf(item, items) {
  const product = productOf(item);
  if (product?.mount === 'wall') {
    return { bottom: floorSurfaceHeight(livingRoom) * 1000 + wallCenterHeight(item) - item.height / 2, height: item.height };
  }
  if (product?.mount === 'ceiling') {
    const height = pendantDrop(item);
    return { bottom: ceilingMm - height, height };
  }
  let bottom = floorAt(item.x, item.z), support;
  if (product?.mount === 'surface') {
    const foot = surfaceFoot(item, product);
    for (const host of [...items, vanitySupport]) {
      if (!supportTypes.has(host.type) || !onTop(foot, host)) continue;
      const top = supportTop(host);
      if (top > bottom) { support = host; bottom = top; }
    }
  }
  return { bottom, height: item.height, support };
}

export function patchFurniture(items, id, patch) {
  const before = items.find(item => item.id === id);
  if (!before) return items;
  const product = productOf({ ...before, ...patch });
  if (product?.canRestOnSurface) {
    const ratio = product.size[0] / product.size[2];
    const wall = product.mount === 'wall';
    const maxWidth = wall ? wallEnd - wallStart : limits.width[1];
    const maxHeight = wall ? wallHeight : limits.height[1];
    const requested = patch.width ?? (patch.height === undefined ? before.width : patch.height * ratio);
    const width = Math.round(Math.max(Math.ceil(limits.height[0] * ratio),
      Math.min(requested, maxWidth, Math.floor(maxHeight * ratio))));
    patch = { ...patch, width, height: Math.round(width / ratio) };
    if (wall) {
      const frame = { ...before, ...patch };
      patch = { ...patch, ...artWallPose(frame, frame.z) };
      if (frame.centerHeight !== undefined) patch.centerHeight = wallCenterHeight(frame);
    }
  }
  if ((patch.width !== undefined || patch.depth !== undefined) && product?.shape === 'round') {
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
    const foot = surfaceFoot(item, product);
    const [u, v] = rotatePoint(foot.x - before.x, foot.z - before.z, -before.rotation);
    const [dx, dz] = rotatePoint(u * after.width / before.width, v * after.depth / before.depth, after.rotation);
    const rotation = (item.rotation + after.rotation - before.rotation + 360) % 360;
    const [ox, oz] = footOffset(item, product, rotation);
    const bound = (n, axis) => Math.max(limits[axis][0], Math.min(limits[axis][1], Math.round(n)));
    return { ...item, rotation, x: bound(after.x + dx - ox, 'x'), z: bound(after.z + dz - oz, 'z') };
  });
}

export function frameSurfaceOptions(frame, items) {
  const product = productOf(frame);
  if (!product?.canRestOnSurface) return [];
  const ratio = product.size[0] / product.size[2];
  const currentSupport = mountingOf(frame, items).support;
  const options = [];
  for (const host of [...items, vanitySupport]) {
    if (!supportTypes.has(host.type)) continue;
    if (host === currentSupport) {
      options.push({ host });
      continue;
    }
    const width = Math.min(frame.width, host.width - 2, Math.floor((ceilingMm - supportTop(host)) * ratio));
    const depth = Math.min(frame.depth, host.depth);
    const height = Math.round(width / ratio);
    if (width < Math.ceil(limits.height[0] * ratio) || depth < limits.depth[0]) continue;
    for (const offset of [0, -.25, .25, -.45, .45]) {
      const [dx, dz] = rotatePoint((host.width - width) * offset, 0, host.rotation);
      const patch = { frameMount: 'surface', width, depth, height, rotation: host.rotation,
        x: Math.round(host.x + dx), z: Math.round(host.z + dz) };
      const placed = { ...frame, ...patch };
      if (mountingOf(placed, items).support !== host || placementWarnings(placed, items).length) continue;
      options.push({ host, patch });
      break;
    }
  }
  return options;
}

export function planOrder(items) {
  const layer = item => productOf(item)?.mount === 'ceiling' ? 2 : item.type === 'lamp' || ['surface', 'wall'].includes(productOf(item)?.mount) ? 1 : floorCovering(item) ? -1 : 0;
  return [...items].sort((a, b) => layer(a) - layer(b));
}

// 상판 아래에 들어가는 가구는 원통 다리와 실제로 겹칠 때만 충돌한다.
function touchesPedestalTable(table, otherFoot, otherTopFromFloor) {
  const product = productOf(table);
  if (table.type !== 'table' || !product?.pedestal) return true;
  const { topThickness, diameter, centers } = product.pedestal;
  const [w, d, h] = product.size;
  if (otherTopFromFloor > table.height * (1 - topThickness / h) + .1) return true;
  const width = diameter * table.width / w / 1000, depth = diameter * table.depth / d / 1000;
  return centers.some(center => {
    const [dx, dz] = rotatePoint(center * table.width / w, 0, table.rotation);
    return overlaps(otherFoot, { x: (table.x + dx) / 1000, z: (table.z + dz) / 1000,
      width, depth, angle: radians(table.rotation), radius: Math.abs(width - depth) < .0001 ? width / 2 : undefined });
  });
}

export function placementWarnings(item, items, { allowUnderTable = true } = {}) {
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
    if (other.id === item.id || floorCovering(other) || other.id === mount.support?.id) return false;
    const otherFoot = toFootprint(other);
    if (!overlaps(footprint, otherFoot)) return false;
    const otherMount = mountingOf(other, items);
    const top = mount.bottom + mount.height, otherTop = otherMount.bottom + otherMount.height;
    if (otherMount.support?.id === item.id || mount.bottom >= otherTop - .1 || otherMount.bottom >= top - .1) return false;
    return !allowUnderTable || (touchesPedestalTable(item, otherFoot, otherTop - mount.bottom) &&
      touchesPedestalTable(other, footprint, top - otherMount.bottom));
  })) warnings.push('다른 가구와 겹쳐요.');
  if (mount.support && mount.bottom + mount.height > ceilingMm) {
    warnings.push(item.type === 'lamp' ? '조명이 천장 위로 올라가요.' : '가구가 천장 위로 올라가요.');
  }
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
  if (product?.mount === 'wall') {
    const sofa = items.find(item => item.type === 'sofa' && item.rotation === 270 &&
      Math.abs(item.x - item.depth / 2 - artWall.fixed * 1000) < 450 && item.z >= wallStart && item.z <= wallEnd);
    const preferred = artWallPose(origin, copy?.z ?? sofa?.z);
    const neighbors = items.filter(item => productOf(item)?.mount === 'wall');
    const positions = neighbors.flatMap(other => {
      const offset = (origin.width + other.width) / 2 + 50;
      return [other.z + offset, other.z - offset];
    });
    for (const z of [preferred.z, ...positions, wallStart, wallEnd]) {
      const mounted = { ...origin, ...artWallPose(origin, z) };
      if (!placementWarnings(mounted, items).length) return mounted;
    }
    return { ...origin, ...preferred };
  }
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
        placementWarnings(item, items, { allowUnderTable: false }).length === 0) return item;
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
  const product = productOf(item);
  if (product?.shape === 'capsule') {
    const [u, v] = rotatePoint(x - box.x, z - box.z, -item.rotation);
    return insideCapsule(u, v, box.width, box.depth, product);
  }
  const c = Math.cos(box.angle), s = Math.sin(box.angle);
  function contains(part) {
    const dx = x - part.x, dz = z - part.z;
    return Math.abs(dx * c + dz * s) <= part.width / 2 && Math.abs(-dx * s + dz * c) <= part.depth / 2;
  }
  return box.parts ? box.parts.some(contains) : contains(box);
}

const layoutKey = 'forest-plan.84b.studio.v3';

// 저장된 가구 목록이 편집기가 다룰 수 있는 형식인지 검사한다. 배치안 저장소도 같은 검사를 쓴다.
export function validateItems(items) {
  if (!Array.isArray(items) || !items.every((item) => item && typeof item.id === 'string' &&
    typeof item.name === 'string' && Object.hasOwn(furnishingTypes, item.type) &&
    (!productOf(item)?.removableGrille || item.grilleOn === undefined || typeof item.grilleOn === 'boolean') &&
    (!productOf(item)?.stand || item.standOn === undefined || typeof item.standOn === 'boolean') &&
    (!productOf(item)?.canRestOnSurface || item.frameMount === undefined || ['wall', 'surface'].includes(item.frameMount)) &&
    (!productOf(item)?.canRestOnSurface || item.centerHeight === undefined ||
      (Number.isInteger(item.centerHeight) && item.centerHeight >= 0 && item.centerHeight <= wallHeight)) &&
    (item.type !== 'lamp' || ((item.lightOn === undefined || typeof item.lightOn === 'boolean') &&
      (item.drop === undefined || (Number.isInteger(item.drop) && item.drop > 0 && item.drop <= ceilingMm)))) &&
    Object.keys(limits).every(key => {
      const [min, max] = itemRange(item.type, key);
      return Number.isInteger(item[key]) && item[key] >= min && item[key] <= max;
    }))) {
    throw new Error('배치 파일의 형식이 올바르지 않습니다.');
  }
  return items.map(item => {
    const product = productOf(item);
    if (product?.model === 'holmerud' && item.shelfSet === undefined && defaultShelfSets.has(item.id)) {
      return { ...item, shelfSet: defaultShelfSets.get(item.id) };
    }
    return product?.shape === 'round' && item.depth !== item.width ? { ...item, depth: item.width } : item;
  });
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
  if (saved === null) return defaultLayout;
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
