import {
  balconyDoorOpening, doorLeaves, doorOpeningHeight, doors, facadeOpenings, floorSurfaceHeight, interiorCeilingHeight,
  interiorWalls, kitchenBaseSections, kitchenWallCabinets, kitchenWorktop, measureRoom, perimeterWalls,
  powderVanity, refrigeratorCabinet, rooms, shoeCabinet, storageLayouts,
} from '../floorPlan84b.js';
import { finishes84b, roomFinishes } from '../finishSchedule84b.js';
import { roomWallEdges, skirtingHeight, wallFaceSpan } from '../roomWallFaces.js';
import { columnWidth, doorColor, doorPalette, fridgeSetSize } from './bespokeColumns.js';
import { furnitureRoom } from './layout.js';
import { furnishingColor, productOf, roundRugId, rugToneOf } from './productCatalog.js';

const finishTones = {
  plank: '밝은 우드', entry: '펄 그레이', art: '비앙코 화이트', kitchen: '샌드 아이보리',
  bathFloor: '라이트 그레이', sharedBath: '웜 아이보리', primaryBath: '오프화이트',
  balconyFloor: '스톤 그레이', livingPaper: '크림 아이보리', primaryPaper: '펄 아이보리',
  bedroomPaper: '그레이지', storagePaper: '웜 그레이', balconyPaint: '크림 화이트',
  balconySkirt: '그레이', trim: '연한 그레이지', entryStone: '스톤 베이지',
  basicWorktop: '브라운 헤이즈', worktop: '비앙코', upperCabinet: '다크 우드', cabinetPet: '웜 화이트',
};

export const livingSchemes = {
  oak: { title: 'A · 크림과 꿀빛 오크', colors: [
    ['#f2e8d5', '크림', 47, '커튼·러그'], ['#d6c3a3', '오트밀', 28, '소파'],
    ['#b88a5b', '꿀빛 오크', 19, '책장·테이블'], ['#878661', '바랜 올리브', 6, '쿠션'],
  ] },
  cognac: { title: 'B · 밀크티와 코냑', colors: [
    ['#e7d3b6', '밀크티', 40, '커튼·러그'], ['#b17c58', '코냑 브라운', 32, '소파'],
    ['#76533e', '월넛', 22, '책장·테이블'], ['#97574d', '벽돌색', 6, '쿠션'],
  ] },
};

// Only solid spans carry a wall finish. Keep the open living/kitchen boundary and glazing out of the take-off.
const wallBands = [...perimeterWalls, ...interiorWalls].map(rect => [rect, 0, interiorCeilingHeight]);
for (const [rect, sill, head] of [...facadeOpenings, balconyDoorOpening, ...doors.map(door => [door.rect, 0, doorOpeningHeight(door)])]) {
  if (sill > 0) wallBands.push([rect, 0, sill]);
  if (head < interiorCeilingHeight) wallBands.push([rect, head, interiorCeilingHeight]);
}

function measureWalls(room) {
  const areas = new Map();
  for (const edge of roomWallEdges(room)) {
    for (const [rect, bottom, top] of wallBands) {
      const span = wallFaceSpan(edge, rect);
      if (!span) continue;
      const length = span[1] - span[0];
      const base = Math.max(bottom, floorSurfaceHeight(room));
      const skirt = Math.max(0, Math.min(top, skirtingHeight(edge.skirt)) - base);
      if (skirt > 0) areas.set(edge.skirt, (areas.get(edge.skirt) ?? 0) + length * skirt);
      const area = length * (top - base - skirt);
      if (area > 0) areas.set(edge.finish, (areas.get(edge.finish) ?? 0) + area);
    }
  }
  return areas;
}

const wallsByRoom = new Map(rooms.map(room => [room.id, measureWalls(room)]));
const rectArea = ([left, back, right, front]) => (right - left) * (front - back);

function addBuiltIns(room, basicKitchen, finish, add) {
  if (room.id === 'kitchen') {
    const { sections, sink, cooktop } = kitchenWorktop;
    const worktopArea = sections.reduce((sum, rect) => sum + rectArea(rect), 0);
    finish(basicKitchen ? 'basicWorktop' : 'worktop', '조리대 상판', worktopArea - rectArea(sink) - rectArea(cooktop.rect));
    add(cooktop.glassColor, '블랙 글라스', '쿡탑', rectArea(cooktop.rect));
    add('#cdd0d0', '스테인리스', '싱크볼', rectArea(sink));
    const { bottom, top, runs } = kitchenWallCabinets;
    const upperLength = runs.reduce((sum, { face, rect: [x1, z1, x2, z2] }) => sum + (face === 'west' ? z2 - z1 : x2 - x1), 0);
    finish(basicKitchen ? 'cabinetPet' : 'upperCabinet', '상부장', upperLength * (top - bottom));
    const sinkX = sections[0][0];
    const baseLength = kitchenBaseSections.reduce((sum, [x1, z1, x2, z2]) => sum + (x1 === sinkX ? z2 - z1 : x2 - x1), 0);
    const { storage, opening, height, openingHeight } = refrigeratorCabinet;
    finish('cabinetPet', '하부장', baseLength * .79);
    finish('cabinetPet', '냉장고장', (storage[2] - storage[0]) * height + (opening[2] - opening[0]) * (height - openingHeight));
  } else if (room.id === 'powder') {
    const { counter, top } = powderVanity;
    finish('entryStone', '화장대 상판', rectArea(counter));
    finish('cabinetPet', '화장대 서랍', (counter[3] - counter[1]) * (top - floorSurfaceHeight(room)));
  } else if (room.id === 'entry') {
    const width = shoeCabinet.panels.reduce((sum, [left, , right]) => sum + right - left, 0);
    finish('cabinetPet', '신발장 문', width * (shoeCabinet.top - shoeCabinet.bottom));
  } else {
    const rack = storageLayouts.find(layout => layout.id === room.id);
    if (!rack) return;
    const shelfArea = rack.parts.reduce((sum, part) => sum + (part.kind === 'shelf' ? rectArea(part.rect) : 0), 0);
    finish('trim', '붙박이 선반', shelfArea);
    const door = doors.find(door => door.roomId === room.id);
    if (door) {
      const width = doorLeaves(door).reduce((sum, leaf) => sum + leaf.width, 0);
      finish('cabinetPet', door.name, width * (doorOpeningHeight(door) - .065));
    }
  }
}

// Distribute tenths by the largest remainders so the displayed shares sum to exactly 100%.
function percentages(entries) {
  const sorted = [...entries].sort((a, b) => b.area - a.area || a.color.localeCompare(b.color));
  const total = sorted.reduce((sum, row) => sum + row.area, 0);
  const shares = sorted.map(row => row.area / total * 1000);
  const tenths = shares.map(Math.floor);
  const remaining = 1000 - tenths.reduce((sum, value) => sum + value, 0);
  const fractions = shares.map((share, index) => ({ index, fraction: share - tenths[index] }));
  for (const { index } of fractions.sort((a, b) => b.fraction - a.fraction).slice(0, remaining)) tenths[index]++;
  return sorted.map((row, index) => ({ color: row.color, label: row.label, sources: [...row.sources], percent: tenths[index] / 10 }));
}

export function currentRoomPalette(room, items, basicKitchen = false) {
  const colors = new Map();
  function add(color, label, source, area) {
    if (!(area > 0)) return;
    const key = color.toLowerCase();
    const row = colors.get(key) ?? { color: key, label, sources: new Set(), area: 0 };
    row.area += area;
    row.sources.add(source);
    colors.set(key, row);
  }
  function finish(key, use, area) {
    const { color, label } = finishes84b[key];
    add(color, finishTones[key], use + ' · ' + label, area);
  }
  const { floor, skirt } = roomFinishes(room);
  finish(floor, '바닥', measureRoom(room).area);
  for (const [key, area] of wallsByRoom.get(room.id)) {
    finish(key, key === skirt ? '걸레받이' : key === 'art' ? '아트월' : '벽', area);
  }
  addBuiltIns(room, basicKitchen, finish, add);
  for (const item of items) {
    const owner = furnitureRoom(item, items);
    if (owner?.id !== room.id) continue;
    const product = productOf(item);
    if (product?.columns) {
      const doorArea = item.width * item.height / 1e6 * columnWidth / fridgeSetSize[0];
      for (const column of product.columns) {
        const color = doorColor(item, column);
        add(color, doorPalette.get(color) ?? '사용자 지정색', item.name + ' · ' + column.label + ' 도어', doorArea);
      }
    } else if (product?.model === roundRugId) {
      const { color, label } = rugToneOf(item);
      add(color, label, item.name + ' · ' + label, Math.PI * (item.width / 2000) ** 2);
    } else {
      const area = item.width * Math.max(item.depth, item.height) / 1e6;
      add(furnishingColor(item), item.name, product ? item.name + ' · ' + product.finish : item.name, area);
    }
  }
  return percentages(colors.values());
}
