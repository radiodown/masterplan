import {
  balconyDoor, bathrooms, bathServiceBoundary, doorLeaf, doors, facadeOpenings, interiorCeilingHeight, interiorWalls,
  kitchenWorktop, perimeterWalls, refrigeratorCabinet, rooms, showerScreenLayout, unitInteriorBoundary,
} from '../floorPlan84b.js';
import { customSize, furnishingTypes, modelPatch, productDimensions } from './productCatalog.js';

export const limits = {
  width: [50, 6000], depth: [50, 6000], height: [50, Math.round(interiorCeilingHeight * 1000)],
  x: [-1000, 11500], z: [-1000, 16500], rotation: [0, 359],
};

export const viewpoints = {
  living: [7.5, 14.2, 320], kitchen: [4.55, 8.96, 105], 'bedroom-1': [3.05, 11.54, 235],
  'bedroom-2': [5.75, 5.50, 37], 'bedroom-3': [4.67, 3.19, 37], entry: [2.78, 5.78, 85],
  corridor: [4.46, 6, 180], 'pantry-1': [2.72, 6.94, 90], 'pantry-2': [5.55, 6.79, 90],
  'bedroom-1-dressing': [1.12, 7.98, 18], 'bedroom-2-dressing': [7.05, 7.02, 70],
  powder: [1.44, 9.82, 270], 'shared-bath': [3.65, 4.16, 291, -16], 'primary-bath': [2.13, 9.80, 63, -15],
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
  createItem('example-desk', '803.542.76', 7120, 2650),
  { ...fridgeExample, ...fridgeBayPose(fridgeExample.depth) },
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
const fixedObstacles = [...[...fixedFixtures, [...bathServiceBoundary[0], ...bathServiceBoundary[2]], balconyDoor].map(asFootprint), ...bathFixtures];
const cabinetOpening = asFootprint(fridgeBayRect);
const thresholdObstacles = doors.map(({ rect }) => asFootprint(rect));
const leafObstacles = doors.map((door) => {
  const { x, z, width, depth, openAngle: angle } = doorLeaf(door);
  return { x: x + Math.cos(angle) * width / 2, z: z + Math.sin(angle) * width / 2, width, depth, angle };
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

export function placementWarnings(item, items) {
  const footprint = toFootprint(item);
  const warnings = [];
  if (!corners(footprint).every(([x, z]) => pointInBoundary(x, z, unitInteriorBoundary))) warnings.push('가구가 실내 경계를 벗어났어요.');
  if (architecture.some((wall) => overlaps(footprint, wall))) warnings.push('가구가 벽 또는 창호와 겹쳐요.');
  if (fixedObstacles.some((fixture) => overlaps(footprint, fixture))) warnings.push('고정 가구, 욕실 기구 또는 창호와 겹쳐요.');
  if (item.height > fridgeBaySize[2] && overlaps(footprint, cabinetOpening)) warnings.push('냉장고 자리 위 상부장과 겹쳐요.');
  if (doorObstacles.some((opening) => overlaps(footprint, opening))) warnings.push('가구가 출입구 또는 열린 문을 가려요.');
  if (items.some((other) => other.id !== item.id && overlaps(footprint, toFootprint(other)))) warnings.push('다른 가구와 겹쳐요.');
  return warnings;
}

export function addFurniture(productId, roomId, items, copy) {
  const room = rooms.find(({ id }) => id === roomId);
  const [x, z] = viewpoints[room.id];
  const id = crypto.randomUUID();
  const origin = copy
    ? { ...copy, id, name: `${copy.name.slice(0, 43)} 복사`, x: Math.min(copy.x + 150, limits.x[1]), z: Math.min(copy.z + 150, limits.z[1]) }
    : createItem(id, productId, Math.round(x * 1000), Math.round(z * 1000));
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

export function canStandAt(x, z, items) {
  const body = { x, z, width: .32, depth: .32, angle: 0 };
  return corners(body).every(([px, pz]) => pointInBoundary(px, pz, unitInteriorBoundary)) &&
    !walkingObstacles.some((obstacle) => overlaps(body, obstacle)) &&
    !items.some((item) => overlaps(body, toFootprint(item)));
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
    Object.entries(limits).every(([key, [min, max]]) => Number.isInteger(item[key]) && item[key] >= min && item[key] <= max))) {
    throw new Error('배치 파일의 형식이 올바르지 않습니다.');
  }
  return items;
}

export function saveLayout(items) {
  localStorage.setItem(layoutKey, JSON.stringify(items));
}
