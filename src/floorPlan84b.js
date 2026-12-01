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

export function floorSurfaceHeight(room) {
  return room?.surface ? .015 : .006;
}

export const publishedExclusiveArea = 84.8855;
export const areaReviewDrawings = { basic: 'A1-1207', expanded: 'A1-1208' };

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
  [.124, 10.385, 1.04, 10.449], [3.734, 11.485, 3.956, 13.76],
  // 발코니와 실외기실
  [-.041, 13.76, 1.835, 14.189], [1.559, 14.856, 1.835, 15.189],
  [3.705, 13.76, 3.956, 15.084],
];

// A1-1208의 두 욕실문은 WPD 7.5×22이며 안으로 열려 입구 벽과 나란해집니다.
export const doors = [
  { rect: [1.62, 5.255, 1.972, 6.365], hinge: 'end', swing: -1, entrance: true },
  { rect: [3.689, 3.955, 3.921, 4.715], hinge: 'end', swing: -1, bathroom: 'shared-bath' },
  { rect: [3.921, 3.616, 4.89, 3.695], hinge: 'start', swing: -1 },
  { rect: [5.029, 5.321, 5.131, 6.245], hinge: 'end', swing: 1 },
  { rect: [5.029, 6.66, 5.131, 7.46], hinge: 'end', swing: 1 },
  { rect: [6.601, 6.245, 7.465, 6.347], hinge: 'end', swing: 1 },
  { rect: [8.55, 7.522, 9.43, 7.76], hinge: 'start', swing: -1 },
  { rect: [2.11, 6.439, 2.96, 6.566], hinge: 'start', swing: 1 },
  { rect: [1.965, 9.56, 2.105, 10.309], hinge: 'end', swing: 1, bathroom: 'primary-bath' },
  { rect: [3.734, 10.449, 3.956, 11.485], hinge: 'start', swing: 1 },
  { rect: [1.559, 14.189, 1.835, 14.856], hinge: 'start', swing: 1 },
];

export function doorLeaf({ rect: [x1, z1, x2, z2], hinge, swing, bathroom }) {
  const alongX = x2 - x1 > z2 - z1;
  const frameWidth = .032;
  const direction = hinge === 'start' ? 1 : -1;
  const bath = bathrooms[bathroom];
  const jamb = alongX ? (z1 + z2) / 2 : (x1 + x2) / 2;
  const hingeAt = direction === 1 ? (alongX ? x1 : z1) + frameWidth : (alongX ? x2 : z2) - frameWidth;
  const x = bath?.oppositeX ?? (alongX ? hingeAt : jamb);
  const z = bath ? bath.entryZ - .049 : (alongX ? jamb : hingeAt);
  const closedAngle = (alongX ? 0 : Math.PI / 2) + (direction === 1 ? 0 : Math.PI);
  return {
    alongX, frameWidth, x, z, closedAngle, openAngle: closedAngle + swing * (bath ? Math.PI / 2 : 1.09),
    width: (alongX ? x2 - x1 : z2 - z1) - frameWidth * 2, depth: .042,
  };
}

export const balconyDoor = [1.835, 13.76, 3.705, 14.034];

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

// 3D 평면에서 냉장고 자리를 보여 주기 위한 예시 치수입니다.
export const exampleRefrigerator = {
  width: .85, depth: .7, height: 1.82,
  x: (recessLeft + recessRight) / 2, z: cabinetFront - .36,
};

// A2-1602의 ㄱ자 상판. 벽에 닿는 면은 실내 마감선에 맞췄습니다.
export const kitchenWorktop = {
  sections: [
    [9.55, 7.76, 10.249, 9.75],
    [8.344, 9.75, 10.249, 10.471],
    [7.601, 9.75, 8.344, 10.551],
  ],
  sink: [9.633, 8.487, 10.074, 9.427],
  cooktop: [8.557, 9.75, 9.144, 10.255],
  // 중심은 쿡탑 폭·깊이에 대한 비율, 화구 반지름은 m입니다.
  burners: [[.26, .59, .070], [.74, .35, .048], [.74, .76, .060]],
};

// 창 양옆과 쿡탑 뒤의 실벽에만 상부장을 붙입니다. 거실 쪽 돌출 상판 위는 열려 있습니다.
const [sinkRun, hobRun, peninsula] = kitchenWorktop.sections;
export const kitchenWorktopOutline = [
  [sinkRun[0], sinkRun[1]], [sinkRun[2], sinkRun[1]], [hobRun[2], hobRun[3]],
  [peninsula[2], hobRun[3]], [peninsula[2], peninsula[3]], [peninsula[0], peninsula[3]],
  [peninsula[0], peninsula[1]], [sinkRun[0], hobRun[1]],
];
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
  { id: 'pantry-1', name: '팬트리 1', boundary: rectangle(2.064, 6.566, 3.375, 7.274) },
  { id: 'pantry-2', name: '팬트리 2', boundary: rectangle(5.131, 6.347, 6.14, 7.556) },
  { id: 'bedroom-2-dressing', name: '드레스룸', context: '침실 2', boundary: rectangle(6.239, 6.347, 7.839, 7.556) },
  { id: 'utility', name: '다용도실', surface: 'utility', boundary: rectangle(8.509, 5.655, 10.395, 7.522) },
  { id: 'bedroom-1-dressing', name: '드레스룸', context: '침실 1', boundary: rectangle(.124, 6.861, 1.965, 9.061) },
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
