// S1-0104, 변경 후 (PDF 1쪽). X는 도면 오른쪽, Z는 도면 아래쪽으로 증가합니다.
// 좌표와 높이 단위는 m이며 구조 그리드의 좌측·상단 교점이 원점입니다.
export const structure = {
  drawing: 'S1-0104',
  grid: [10.675, 15.5],
  storey: 2.8,
  slab: .21,
  bathroomSlab: .18,
  cutHeight: 1.38,
};

export const architecturalDrawing = { building: '216동', floor: '지상 2층', number: 'A2-1602' };
// 전달받은 실내 바닥 마감면부터 천장 마감면까지의 높이(미터).
export const interiorCeilingHeight = 2.3;

// 다용도실 북쪽 벽 앞에 두고 도어는 주방 쪽으로 연다. 중심 좌표는 mm.
export const utilityWasher = { productId: 'WH90F2522BBHW', pose: { x: 9820, z: 6200, rotation: 0 } };

export function floorSurfaceHeight(room) {
  return room?.surface ? .015 : .006;
}

export const publishedExclusiveArea = 84.8855;
export const areaReviewDrawings = { basic: 'A1-1207', expanded: 'A1-1208' };

// A1-1208 확장형 파우더룸 서쪽 벽. 상판의 폭·깊이는 평면도 비례, 높이와 선반은 입체도 기준 추정값입니다.
const vanityWallX = .128, vanityBackZ = 9.223;
const vanityFrontX = vanityWallX + .470, vanityEndZ = vanityBackZ + 1.150, vanityShelfEndZ = vanityBackZ + .165;
const mirrorStartZ = vanityShelfEndZ + .055, mirrorEndZ = vanityEndZ - .055, mirrorX = vanityWallX + .019;
const mirrorBottom = floorSurfaceHeight() + .786, vanityUpperTop = floorSurfaceHeight() + 1.94;
export const powderVanity = {
  counter: [vanityWallX, vanityBackZ, vanityFrontX, vanityEndZ],
  plinth: [vanityWallX, vanityBackZ + .012, vanityFrontX - .055, vanityEndZ - .012],
  shelves: [vanityWallX, vanityBackZ, vanityWallX + .435, vanityShelfEndZ],
  mirror: [vanityWallX, mirrorStartZ, mirrorX, mirrorEndZ],
  top: floorSurfaceHeight() + .75, mirrorBottom, upperTop: vanityUpperTop,
  mirrorLight: {
    x: mirrorX + .002, centersZ: [mirrorStartZ + .032, mirrorEndZ - .032], width: .016,
    bottom: mirrorBottom + .032, top: vanityUpperTop - .032, color: 0xfff8ef,
  },
};

export const outline = [
  [3.555, -.125], [8.355, -.125], [8.355, 5.27], [10.675, 5.27],
  [10.675, 10.885], [8.76, 10.885], [8.76, 15.5], [-.29, 15.5],
  [-.29, 6.49], [1.62, 6.49], [1.62, 1.495], [3.555, 1.495],
];

// [좌측 X, 상단 Z, 우측 X, 하단 Z]. 외측 골조와 A2-1602 실내 마감면 사이의 벽입니다.
export const perimeterWalls = [
  [3.555, -.125, 8.355, .127], [3.555, .127, 3.921, 1.745],
  [1.62, 1.495, 3.555, 1.745], [3.805, 1.745, 3.921, 2.286],
  [1.62, 1.745, 1.972, 5.255], [1.62, 6.365, 1.972, 6.861],
  [-.29, 6.49, 1.62, 6.861], [-.29, 6.861, .124, 14.046], [-.29, 14.046, -.041, 15.5],
  [7.941, .127, 8.355, .83], [7.941, 2.43, 8.355, 3.62],
  [7.941, 5.22, 8.355, 5.655], [8.355, 5.27, 10.675, 5.655],
  [10.395, 5.655, 10.675, 6.045], [10.395, 7.245, 10.675, 7.76],
  [10.249, 7.76, 10.675, 8.35], [10.249, 9.55, 10.675, 10.885],
  [8.76, 10.471, 10.249, 10.885], [8.344, 10.471, 8.76, 11.9],
  [8.344, 13.7, 8.76, 15.5], [7.79, 15.084, 8.344, 15.5], [3.705, 15.084, 4.59, 15.5],
  [-.041, 15.189, .21, 15.5], [1.46, 15.189, 1.81, 15.5], [3.51, 15.189, 3.705, 15.5],
];

// 외부 개구부는 단면 A(280+2200), B(1230+1250), C(1280+1200)를 따릅니다.
// 마지막 두 값은 하단 높이와 개구부 상단 높이입니다.
const kitchenWindow = [10.249, 8.35, 10.675, 9.55];
export const facadeOpenings = [
  [[7.941, .83, 8.355, 2.43], 1.23, 2.48],
  [[7.941, 3.62, 8.355, 5.22], 1.23, 2.48],
  [[10.395, 6.045, 10.675, 7.245], 1.28, 2.48],
  [kitchenWindow, 1.23, 2.48],
  [[8.344, 11.9, 8.76, 13.7], .28, 2.48],
  [[4.59, 15.084, 7.79, 15.5], .28, 2.48],
  [[1.81, 15.189, 3.51, 15.5], .28, 2.48],
  [[.21, 15.189, 1.46, 15.5], .28, 2.48, 'louver'],
];

// 현관 문턱과 양쪽 벽이 복도로 맞닿는 마감선입니다.
const entryCorridorX = 3.959;
const entryReturnX = 3.851;
const entryReturnZ = 5.25;

// A1-1208에서 현관 북쪽의 신발장은 공용욕실 벽과 현관 턱 사이에 들어간다.
const shoeLeft = 1.972, shoeBack = 4.855;
const shoeStile = .018, shoeDoorWidth = (entryReturnX - shoeLeft - 2 * shoeStile) / 4;
export const shoeCabinet = {
  rect: [shoeLeft, shoeBack, entryReturnX, entryReturnZ],
  bottom: floorSurfaceHeight({ surface: 'entry' }) + .075, top: interiorCeilingHeight - .028,
  panels: Array.from({ length: 4 }, (_, index) => {
    const left = shoeLeft + shoeStile + index * shoeDoorWidth;
    const startGap = index === 2 ? .0045 : .0025, endGap = index === 1 ? .0045 : .0025;
    return [left + startGap, entryReturnZ - .019, left + shoeDoorWidth - endGap, entryReturnZ];
  }),
};

// A2-1602의 욕실 마감선. 두 욕실은 급수 기구가 붙는 벽과 출입구의 방향이 서로 반대입니다.
export const bathrooms = {
  'shared-bath': {
    fixture: 'tub', plumbingX: 2.089, wetWallX: 2.191, oppositeX: 3.689,
    backZ: 2.315, stepZ: 3.216, entryZ: 4.715,
  },
  'primary-bath': {
    fixture: 'shower', plumbingX: 3.705, wetWallX: 3.607, oppositeX: 2.105,
    backZ: 7.909, stepZ: 8.811, entryZ: 10.309,
  },
};

// 샤워부스의 고정 유리와 안으로 열린 유리문. 좌표는 급수 벽과 샤워실 안쪽 벽 기준입니다.
export function showerScreenLayout(bath) {
  const width = Math.abs(bath.oppositeX - bath.plumbingX);
  const start = Math.abs(bath.wetWallX - bath.plumbingX) + .012;
  const hinge = width - .021, length = .67;
  const z = bath.stepZ - bath.backZ - .022;
  const angle = 72 * Math.PI / 180;
  return { start, end: hinge - length - .006, hinge, z, length, angle,
    tipX: hinge - length * Math.cos(angle), tipZ: z - length * Math.sin(angle) };
}

function bathroomBoundary({ plumbingX, wetWallX, oppositeX, backZ, stepZ, entryZ }) {
  return [[wetWallX, backZ], [oppositeX, backZ], [oppositeX, entryZ],
    [plumbingX, entryZ], [plumbingX, stepZ], [wetWallX, stepZ]];
}

export const primaryBedroomLivingWall = [3.734, 11.485, 3.956, 13.76];

export const interiorWalls = [
  // 공용욕실과 현관
  [1.972, 2.229, 3.921, 2.315], [1.972, 2.315, 2.191, 3.216],
  [1.972, 3.216, 2.089, 4.715], [3.689, 2.315, 3.921, 3.955],
  [1.972, 4.715, entryCorridorX, 4.855], [entryReturnX, 4.855, entryCorridorX, entryReturnZ],
  // 침실 2·3과 다용도실
  [4.89, 3.616, 5.029, 3.695], [5.029, 3.137, 7.941, 3.235],
  [5.029, 3.235, 5.131, 5.321], [5.029, 6.245, 5.131, 6.66],
  [5.131, 6.245, 6.601, 6.347], [7.465, 6.245, 7.839, 6.347],
  [6.14, 6.347, 6.239, 7.556], [5.029, 7.46, 5.131, 7.556], [5.029, 7.556, 7.839, 7.76],
  [7.941, 5.655, 8.509, 6.245], [7.839, 6.245, 8.509, 7.522],
  [7.839, 7.522, 8.55, 7.76], [9.43, 7.522, 10.395, 7.76],
  // 팬트리 1, 침실 1, 부부욕실
  [1.972, 6.439, 2.11, 6.566], [2.96, 6.439, entryCorridorX, 6.566],
  [1.965, 6.566, 2.064, 7.274], [3.375, 6.566, entryCorridorX, 7.274],
  [1.965, 7.274, 3.934, 7.909], [1.965, 7.909, 2.105, 9.56],
  [3.607, 7.909, 3.934, 8.811], [3.705, 8.811, 3.934, 10.309],
  [.124, 9.061, .6, 9.214], [1.46, 9.061, 1.965, 9.214],
  [1.965, 10.309, 3.734, 10.449], [3.734, 10.309, 3.934, 10.449],
  [.124, 10.385, 1.04, 10.449], primaryBedroomLivingWall,
  // 발코니와 실외기실
  [-.041, 13.76, 1.835, 14.189], [1.559, 14.856, 1.835, 15.189],
  [3.705, 13.76, 3.956, 15.084],
];

// A1-1208의 두 욕실문은 WPD 7.5×22이며 안으로 열려 입구 벽과 나란해집니다.
export const doors = [
  { id: 'entry', rect: [1.62, 5.255, 1.972, 6.365], hinge: 'end', swing: -1, entrance: true },
  { id: 'shared-bath', rect: [3.689, 3.955, 3.921, 4.715], hinge: 'end', swing: -1, bathroom: 'shared-bath' },
  { id: 'bedroom-3', rect: [3.921, 3.616, 4.89, 3.695], hinge: 'start', swing: -1 },
  { id: 'bedroom-2', rect: [5.029, 5.321, 5.131, 6.245], hinge: 'end', swing: 1 },
  { id: 'pantry-2', rect: [5.029, 6.66, 5.131, 7.46], hinge: 'start', swing: 1, paired: true, roomId: 'pantry-2', name: '복도 팬트리 문' },
  { id: 'bedroom-2-dressing', rect: [6.601, 6.245, 7.465, 6.347], hinge: 'start', swing: -1, paired: true, roomId: 'bedroom-2-dressing', name: '침실 2 드레스룸 문' },
  { id: 'utility', rect: [8.55, 7.522, 9.43, 7.76], hinge: 'start', swing: -1 },
  { id: 'pantry-1', rect: [2.11, 6.439, 2.96, 6.566], hinge: 'start', swing: -1, paired: true, roomId: 'pantry-1', name: '현관창고 문' },
  { id: 'primary-bath', rect: [1.965, 9.56, 2.105, 10.309], hinge: 'end', swing: 1, bathroom: 'primary-bath' },
  { id: 'bedroom-1', rect: [3.734, 10.449, 3.956, 11.485], hinge: 'start', swing: 1 },
  { id: 'outdoor-unit', rect: [1.559, 14.189, 1.835, 14.856], hinge: 'start', swing: 1 },
];

export function doorOpeningHeight({ bathroom, entrance, paired }) {
  if (paired) return interiorCeilingHeight - .035;
  return bathroom ? 2.2 : entrance ? 2.18 : 2.1;
}

export function doorLeaf({ rect: [x1, z1, x2, z2], hinge, swing, bathroom, paired }) {
  const alongX = x2 - x1 > z2 - z1;
  const frameWidth = .032;
  const direction = hinge === 'start' ? 1 : -1;
  const bath = bathrooms[bathroom];
  const depth = paired ? .022 : .042;
  const jambStart = alongX ? z1 : x1, jambEnd = alongX ? z2 : x2;
  const jamb = paired ? jambStart + depth / 2 : (jambStart + jambEnd) / 2;
  const inset = frameWidth + (paired ? depth / 2 : 0);
  const hingeAt = direction === 1 ? (alongX ? x1 : z1) + inset : (alongX ? x2 : z2) - inset;
  const x = bath?.oppositeX ?? (alongX ? hingeAt : jamb);
  const z = bath ? bath.entryZ - .049 : (alongX ? jamb : hingeAt);
  const closedAngle = (alongX ? 0 : Math.PI / 2) + (direction === 1 ? 0 : Math.PI);
  const clearWidth = (alongX ? x2 - x1 : z2 - z1) - 2 * inset;
  return {
    alongX, frameWidth, x, z, closedAngle, openAngle: closedAngle + swing * (bath || paired ? Math.PI / 2 : 1.09),
    width: paired ? (clearWidth - .004) / 2 : clearWidth, depth,
  };
}

export function doorLeaves(door) {
  const first = doorLeaf(door);
  if (!door.paired) return [first];
  return [first, doorLeaf({ ...door, hinge: door.hinge === 'start' ? 'end' : 'start', swing: -door.swing })];
}

export function doorFootprint({ x, z, width, depth }, angle) {
  return { x: x + Math.cos(angle) * width / 2, z: z + Math.sin(angle) * width / 2, width, depth, angle };
}

export const balconyDoor = [1.835, 13.76, 3.705, 14.034];
export const balconyDoorOpening = [balconyDoor, .025, 2.13];
const [balconyLeft, balconyFront, balconyRight, balconyBack] = balconyDoor;
export const balconyDoorFrameWidth = .045;
const balconyPanelWidth = (balconyRight - balconyLeft - 2 * balconyDoorFrameWidth) / 2 + .012;
const balconyTrackZ = (balconyFront + balconyBack) / 2;
const balconyFixedX = balconyLeft + balconyDoorFrameWidth + balconyPanelWidth / 2;
const balconySlidingX = balconyRight - balconyDoorFrameWidth - balconyPanelWidth / 2;
export const balconyDoorPanels = [
  { x: balconyFixedX, openX: balconyFixedX, z: balconyTrackZ + .026, width: balconyPanelWidth, depth: .040 },
  { x: balconySlidingX, openX: balconyFixedX, z: balconyTrackZ - .026, width: balconyPanelWidth, depth: .040 },
];

export function balconyPanelFootprint({ x, openX, z, width, depth }, progress = 0) {
  return { x: x + (openX - x) * progress, z, width, depth, angle: 0 };
}

// A2-1602의 양쪽 마감판 사이에 왼쪽 수납장과 냉장고 자리를 배치합니다.
const cabinetLeft = 5.029, cabinetRight = 8.22, cabinetBack = 7.76, cabinetFront = 8.557;
const recessLeft = 6.058, recessRight = 8.131, recessBack = 7.79;
export const refrigeratorCabinet = {
  height: interiorCeilingHeight,
  openingHeight: 1.95,
  endPanels: [[cabinetLeft, cabinetBack, 5.121, cabinetFront], [recessRight, cabinetBack, cabinetRight, cabinetFront]],
  storage: [5.121, cabinetBack, recessLeft, cabinetFront],
  backPanel: [recessLeft, cabinetBack, recessRight, recessBack],
  opening: [recessLeft, recessBack, recessRight, cabinetFront],
};

const [bayLeft, bayBack, bayRight, bayFront] = refrigeratorCabinet.opening.map(m => Math.round(m * 1000));
export const fridgeBaySize = [bayRight - bayLeft, bayFront - bayBack, Math.round(refrigeratorCabinet.openingHeight * 1000)];

export function fridgeBayPose(depth, flushFront = false) {
  const spare = Math.max(0, fridgeBaySize[1] - depth);
  const backGap = flushFront ? spare : Math.min(20, spare);
  return { x: Math.round((bayLeft + bayRight) / 2), z: bayBack + Math.ceil(depth / 2) + backGap, rotation: 0 };
}

// A2-1602의 ㄱ자 상판. 벽에 닿는 면은 실내 마감선에 맞췄습니다.
export const kitchenWorktop = {
  sections: [
    [9.55, 7.76, 10.249, 9.75],
    [8.344, 9.75, 10.249, 10.471],
    [7.601, 9.75, 8.344, 10.551],
  ],
  sink: [9.633, 8.487, 10.074, 9.427],
  cooktop: {
    rect: [8.557, 9.75, 9.144, 10.255],
    glassColor: '#101113', markingColor: '#929597',
    // 기존 쿡탑 자리에 배치한 3구 예시. 중심은 폭·깊이의 비율, 반지름은 m입니다.
    zones: [[.26, .59, .112], [.74, .35, .078], [.74, .76, .092]],
  },
};

const [sinkRun, hobRun, peninsula] = kitchenWorktop.sections;
// 싱크볼 왼쪽 문짝 한 칸을 폭 600 mm의 빌트인 설치 자리로 쓴다.
const dishwasherEnd = kitchenWorktop.sink[1] - .072;
export const dishwasherBay = {
  productId: 'DW90F79P1USWS',
  opening: [sinkRun[0], dishwasherEnd - .600, sinkRun[2], dishwasherEnd],
  frontX: sinkRun[0] + .009, openingTop: .826,
};
export const kitchenBaseSections = [
  [sinkRun[0], sinkRun[1], sinkRun[2], dishwasherBay.opening[1]],
  [sinkRun[0], dishwasherEnd, sinkRun[2], sinkRun[3]],
  hobRun, peninsula,
];

// 편집기 배치 좌표는 mm이고, 90도 회전한 도어는 싱크대 앞 통로(-X)를 향한다.
export function dishwasherBayPose(depthMm) {
  const [, start, , end] = dishwasherBay.opening;
  return { x: Math.round(dishwasherBay.frontX * 1000 + depthMm / 2), z: Math.round((start + end) * 500), rotation: 90 };
}

export const kitchenWorktopOutline = [
  [sinkRun[0], sinkRun[1]], [sinkRun[2], sinkRun[1]], [hobRun[2], hobRun[3]],
  [peninsula[2], hobRun[3]], [peninsula[2], peninsula[3]], [peninsula[0], peninsula[3]],
  [peninsula[0], peninsula[1]], [sinkRun[0], hobRun[1]],
];
// 창 양옆과 쿡탑 뒤의 실벽에만 상부장을 붙입니다. 거실 쪽 돌출 상판 위는 열려 있습니다.
const upperDepth = .335;
export const kitchenWallCabinets = {
  bottom: 1.56, top: interiorCeilingHeight,
  runs: [
    { face: 'west', rect: [sinkRun[2] - upperDepth, sinkRun[1], sinkRun[2], kitchenWindow[1]] },
    { face: 'west', rect: [sinkRun[2] - upperDepth, kitchenWindow[3], sinkRun[2], hobRun[3] - upperDepth] },
    { face: 'north', rect: [hobRun[0], hobRun[3] - upperDepth, hobRun[2], hobRun[3]] },
  ],
};

const rectangle = (left, top, right, bottom) => [[left, top], [right, top], [right, bottom], [left, bottom]];

// A1-1208의 작은 수납실 선반은 약 300 mm 깊이로 벽을 따른다.
const smallShelfDepth = .30, cornerInset = smallShelfDepth + .003;
const pantryLevels = [.23, .66, 1.10, 1.53, 2.03];

function smallStorageLayout(id, bounds, walls) {
  const [left, north, right, south] = bounds;
  const floor = floorSurfaceHeight(), gap = .012;
  const parts = [], runs = [];
  for (const { wall, startInset = gap, endInset = gap, bays = 1, heights, railShelves = [] } of walls) {
    const alongX = wall === 'north' || wall === 'south';
    const start = (alongX ? left : north) + startInset, end = (alongX ? right : south) - endInset;
    const wallAt = { north, south, west: left, east: right }[wall];
    const inward = wall === 'north' || wall === 'west' ? 1 : -1;
    // u는 벽을 따른 좌표, v는 선반 뒤쪽에서 통로로 잰 거리다.
    function footprint(u1, u2, v1, v2) {
      const a = wallAt + inward * (gap + v1), b = wallAt + inward * (gap + v2);
      return alongX ? [u1, Math.min(a, b), u2, Math.max(a, b)] : [Math.min(a, b), u1, Math.max(a, b), u2];
    }
    function part(kind, u1, u2, v1, v2, bottom, top) {
      parts.push({ kind, rect: footprint(u1, u2, v1, v2), bottom, top, alongX });
    }
    runs.push({ wall, rect: footprint(start, end, 0, smallShelfDepth - gap) });
    const joints = Array.from({ length: bays + 1 }, (_, i) => start + (end - start) * i / bays);
    const posts = [start + .022, ...joints.slice(1, -1), end - .022];
    for (const u of posts) {
      part('standard', u - .013, u + .013, .014, .033, floor + .015, interiorCeilingHeight - .012);
      for (const lip of [u - .010, u + .010]) {
        part('standard', lip - .003, lip + .003, .033, .041, floor + .015, interiorCeilingHeight - .012);
      }
    }
    for (const height of heights) {
      const top = floor + height;
      for (let i = 0; i < bays; i++) {
        const u1 = joints[i] + (i === 0 ? 0 : .002), u2 = joints[i + 1] - (i + 1 === bays ? 0 : .002);
        part('shelf', u1, u2, .002, smallShelfDepth - gap, top - .022, top);
      }
      for (const u of posts) part('bracket', u - .009, u + .009, .041, smallShelfDepth - .036, top - .045, top - .022);
      if (railShelves.includes(height)) {
        const y = top - .105, v = smallShelfDepth - .075;
        part('rail', start + .012, end - .012, v - .013, v + .013, y - .013, y + .013);
        for (const u of posts) part('socket', u - .010, u + .010, v - .010, v + .010, y, top - .022);
      }
    }
  }
  return { id, boundary: rectangle(...bounds), runs, parts, center: [(left + right) / 2, (north + south) / 2] };
}

export const entryPantry = smallStorageLayout('pantry-1', [2.064, 6.566, 3.375, 7.274], [
  { wall: 'east', bays: 2, heights: pantryLevels },
  { wall: 'south', endInset: cornerInset, heights: pantryLevels.slice(3) },
]);

// 팬트리2는 복도에서 동쪽으로 들어간다. 북쪽에는 다단 선반, 동쪽에는 큰 짐을 놓는 하부 공간을 둔다.
export const corridorPantry = smallStorageLayout('pantry-2', [5.131, 6.347, 6.14, 7.556], [
  { wall: 'north', startInset: .065, bays: 2, heights: pantryLevels },
  { wall: 'east', startInset: cornerInset, endInset: .055, bays: 2, heights: pantryLevels.slice(2) },
]);

// 드레스룸2는 침실 쪽(북쪽)이 입구다. 선반 자리는 확장형 평면도, 단·봉 높이는 안방 시스템장을 준용한다.
export const bedroom2Dressing = smallStorageLayout('bedroom-2-dressing', [6.239, 6.347, 7.839, 7.556], [
  { wall: 'south', bays: 3, heights: [.18, .59, 1.01, 1.52, 2.03] },
  { wall: 'west', startInset: .065, endInset: cornerInset, heights: [.18, 2.03], railShelves: [2.03] },
  { wall: 'east', startInset: .065, endInset: cornerInset, heights: [.18, 1.01, 2.03], railShelves: [1.01, 2.03] },
]);

// A1-1208과 216동 A2-1602의 드레스룸1. 끝벽은 막혀 있고 약 400 mm 깊이의 선반이 세 벽을 따른다.
function primaryDressingLayout() {
  const left = .124, back = 6.861, right = 1.965, entry = 9.061;
  const depth = .40, clearance = .010, returnZ = back + depth;
  const runs = [
    { wall: 'back', rect: [left + clearance, back + clearance, right - clearance, returnZ] },
    { wall: 'west', rect: [left + clearance, returnZ + .002, left + depth, entry - .055] },
    { wall: 'east', rect: [right - depth, returnZ + .002, right - clearance, entry - .055] },
  ];
  const floor = floorSurfaceHeight(), thickness = .024;
  // 단 높이·봉 높이·철물 단면은 참고 사진을 따른 모델 치수다. 모든 부재의 높이 기준은 슬래브 상면이다.
  const low = floor + .165, mid = floor + 1.00, high = floor + 2.035;
  const parts = [];
  for (const { wall, rect: [x1, z1, x2, z2] } of runs) {
    const alongX = wall === 'back';
    const length = alongX ? x2 - x1 : z2 - z1, shelfDepth = alongX ? z2 - z1 : x2 - x1;
    const inner = alongX ? .30 : 1 / 3;
    const stations = [.034, length * inner, length * (1 - inner), length - .034];
    // u는 벽을 따른 거리, v는 벽에서 통로 쪽 거리다. 이 단면을 모델과 편집기 충돌 판정이 함께 쓴다.
    function part(kind, u1, u2, v1, v2, bottom, top) {
      let rect;
      if (alongX) rect = [x1 + u1, z1 + v1, x1 + u2, z1 + v2];
      else if (wall === 'west') rect = [x1 + v1, z1 + u1, x1 + v2, z1 + u2];
      else rect = [x2 - v2, z1 + u1, x2 - v1, z1 + u2];
      parts.push({ kind, rect, bottom, top, alongX });
    }
    function shelf(top, start, end, supports) {
      const joints = [start, ...supports.slice(1, -1), end];
      for (let i = 1; i < joints.length; i++) {
        const from = joints[i - 1] + (i === 1 ? 0 : .0015);
        const to = joints[i] - (i === joints.length - 1 ? 0 : .0015);
        part('shelf', from, to, .018, shelfDepth, top - thickness, top);
      }
      for (const u of supports) part('bracket', u - .009, u + .009, .008, shelfDepth - .045, top - thickness - .024, top - thickness);
    }
    for (const u of stations) {
      part('standard', u - .014, u + .014, 0, .014, low - .065, high + .025);
      for (const lip of [u - .010, u + .010]) {
        part('standard', lip - .004, lip + .004, .014, .018, low - .065, high + .025);
      }
    }
    for (const top of [low, mid, high]) shelf(top, 0, length, stations);
    if (alongX) {
      const central = stations.slice(1, 3);
      for (const top of [floor + .55, floor + 1.59]) shelf(top, central[0] - .022, central[1] + .022, central);
    } else {
      for (const top of [mid, high]) {
        const y = top - .10, v = .265, radius = .013;
        part('rail', .012, length - .012, v - radius, v + radius, y - radius, y + radius);
        for (const u of stations) part('socket', u - .011, u + .011, v - .010, v + .010, y, top - thickness);
      }
    }
  }
  return { id: 'bedroom-1-dressing', boundary: rectangle(left, back, right, entry), runs, parts,
    center: [(left + right) / 2, (back + entry) / 2] };
}
export const primaryDressing = primaryDressingLayout();
export const storageLayouts = [entryPantry, corridorPantry, primaryDressing, bedroom2Dressing];

// 공용욕실 벽에 붙은 설비 공간. 세대 면적 경계 밖입니다.
export const bathServiceBoundary = rectangle(1.975, 1.845, 3.805, 2.229);

// A2-1602의 바닥 쪽 마감선. 개방형 공간은 외벽의 꺾임과 실 사이 경계를 따릅니다.
export const rooms = [
  { id: 'bedroom-3', name: '침실 3', boundary: [
    [3.921, .127], [7.941, .127], [7.941, 3.137], [5.029, 3.137], [5.029, 3.616], [3.921, 3.616],
  ] },
  { id: 'bedroom-2', name: '침실 2', boundary: rectangle(5.131, 3.235, 7.941, 6.245) },
  { id: 'shared-bath', name: '공용욕실', surface: 'bath', boundary: bathroomBoundary(bathrooms['shared-bath']) },
  { id: 'entry', name: '현관', surface: 'entry', boundary: [
    [1.972, 4.855], [entryReturnX, 4.855], [entryReturnX, entryReturnZ],
    [entryCorridorX, entryReturnZ], [entryCorridorX, 6.439], [1.972, 6.439],
  ] },
  // 주방과 이어지는 쪽은 냉장고장 앞의 주방 경계에 맞춥니다.
  { id: 'corridor', name: '복도', boundary: [
    [3.921, 3.695], [5.029, 3.695], [5.029, 8.579], [3.934, 8.579],
    [3.934, 7.274], [entryCorridorX, 7.274], [entryCorridorX, 4.715], [3.921, 4.715],
  ] },
  { id: entryPantry.id, name: '팬트리 1', context: '현관', boundary: entryPantry.boundary },
  { id: corridorPantry.id, name: '팬트리 2', boundary: corridorPantry.boundary },
  { id: bedroom2Dressing.id, name: '드레스룸', context: '침실 2', boundary: bedroom2Dressing.boundary },
  { id: 'utility', name: '다용도실', surface: 'utility', boundary: rectangle(8.509, 5.655, 10.395, 7.522) },
  { id: primaryDressing.id, name: '드레스룸', context: '침실 1', boundary: primaryDressing.boundary },
  { id: 'powder', name: '파우더룸', boundary: rectangle(.124, 9.214, 1.965, 10.385) },
  { id: 'primary-bath', name: '부부욕실', surface: 'bath', boundary: bathroomBoundary(bathrooms['primary-bath']) },
  { id: 'kitchen', name: '주방·식당', boundary: [
    [5.131, 7.76], [10.249, 7.76], [10.249, 10.471], [3.934, 10.471], [3.934, 8.579], [5.131, 8.579],
  ] },
  { id: 'bedroom-1', name: '침실 1', boundary: rectangle(.124, 10.449, 3.734, 13.76) },
  { id: 'living', name: '거실', boundary: rectangle(3.956, 10.471, 8.344, 15.084) },
  { id: 'outdoor-unit', name: '실외기실', surface: 'utility', boundary: rectangle(-.041, 14.189, 1.559, 15.189) },
  { id: 'balcony', name: '발코니', surface: 'utility', boundary: rectangle(1.835, 14.034, 3.705, 15.189) },
];

export function roomName({ name, context }) {
  return context ? `${name} (${context})` : name;
}

function polygonArea(points) {
  let doubleArea = 0;
  for (let index = 0; index < points.length; index++) {
    const [x, z] = points[index];
    const [nextX, nextZ] = points[(index + 1) % points.length];
    doubleArea += x * nextZ - z * nextX;
  }
  return Math.abs(doubleArea) / 2;
}

export function measureRoom({ boundary }) {
  const millimeters = boundary.map(([x, z]) => [Math.round(x * 1_000), Math.round(z * 1_000)]);
  const horizontal = millimeters.map(([x]) => x);
  const vertical = millimeters.map(([, z]) => z);
  return {
    width: (Math.max(...horizontal) - Math.min(...horizontal)) / 1_000,
    depth: (Math.max(...vertical) - Math.min(...vertical)) / 1_000,
    area: polygonArea(millimeters) / 1_000_000,
  };
}

// A2-1602의 외벽 마감 안쪽 윤곽. 창 주변은 인접 벽면의 연장선으로 잽니다.
export const unitInteriorBoundary = [
  [3.921, .127], [7.941, .127], [7.941, 5.655], [10.395, 5.655],
  [10.395, 7.76], [10.249, 7.76], [10.249, 10.471], [8.344, 10.471],
  [8.344, 15.084], [3.705, 15.084], [3.705, 15.189], [-.041, 15.189],
  [-.041, 14.046], [.124, 14.046], [.124, 6.861], [1.972, 6.861],
  [1.972, 2.286], [3.921, 2.286],
];

// 검산표에서 사용한 기본형·확장형 이미지에 같은 10,675 × 15,500 mm 구조 그리드를 적용합니다.
// 이미지 좌표 (104, 702)는 3D 모델과 같은 구조 기준점입니다.
const drawingX = (pixel) => (pixel - 104) * structure.grid[0] / (1133 - 104);
const drawingZ = (pixel) => (pixel - 702) * structure.grid[1] / (2196 - 702);
const drawingBoundary = (points) => points.map(([x, z]) => [drawingX(x), drawingZ(z)]);
const sharedInteriorEdge = [
  [116, 2028], [116, 1362], [296, 1362], [296, 1316], [277, 1316],
  [277, 1207], [296, 1207], [296, 915], [481, 915],
];
const basicInteriorBoundary = drawingBoundary([
  [481, 713], [685, 713], [685, 994], [802, 994], [802, 1245],
  [870, 1245], [870, 1304], [860, 1304], [860, 1448], [930, 1448],
  [930, 1712], [793, 1712], [793, 2034], [483, 2034], [483, 2028],
  ...sharedInteriorEdge,
]);
const expandedInteriorBoundary = drawingBoundary([
  [481, 713], [870, 713], [870, 1305], [860, 1305], [860, 1448],
  [1093, 1448], [1093, 1712], [909, 1712], [909, 2156], [483, 2156],
  [483, 2028], ...sharedInteriorEdge,
]);

// 발코니 1 모서리는 별도로 산입합니다. 나머지 띠는 벽 중심선에서 1.5 m를 공제한 부분입니다.
const balcony2Start = drawingZ(1228);
const balcony2Return = balcony2Start + 2.110;
export const exclusiveAreaBoundary = {
  interior: basicInteriorBoundary,
  balconies: [
    rectangle(drawingX(810), drawingZ(2051), drawingX(925), drawingZ(2172)),
    rectangle(drawingX(928) + 1.5, balcony2Start, drawingX(1109), balcony2Return),
    rectangle(drawingX(956) + 1.5, balcony2Return, drawingX(1109), balcony2Return + 3.085),
    rectangle(drawingX(711) + 1.5, 0, drawingX(886), 2.850),
  ],
  service: rectangle(drawingX(304), drawingZ(1415), drawingX(464), drawingZ(1452)),
};

const basicInterior = polygonArea(exclusiveAreaBoundary.interior);
const balconyArea = exclusiveAreaBoundary.balconies.reduce((total, boundary) => total + polygonArea(boundary), 0);
const serviceArea = polygonArea(exclusiveAreaBoundary.service);

export const areaEstimate = {
  interior: polygonArea(expandedInteriorBoundary),
  withAccessorySpaces: measureRoom({ boundary: unitInteriorBoundary }).area,
  exclusive: basicInterior + balconyArea - serviceArea,
  basicInterior,
  balconyArea,
  serviceArea,
};
