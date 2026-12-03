import * as THREE from 'three';
import { cushion, deskTop, duvet, furnitureParts, loft, mediaTop, piping, turnedProfile } from './furnitureGeometry.js';
import { chair } from './chairModels.js';
import { lamp } from './lampModels.js';
import { holmerud } from './holmerudModel.js';
import { denton85, linton85, setSpeakerOptions } from './wharfedaleModels.js';
import { leakStereo130 } from './leakStereo130Model.js';
import { roundRug } from './roundRugModel.js';
import { bespokeDishwasher, fitOnebodyDoors, jetBot, kitchenFit, onebody } from './applianceModels.js';
import { bespokeFridgeSet, makeDoorMaterials, setDoorColors } from './bespokeFridgeModel.js';
import { fridgeSetId } from './bespokeColumns.js';
import { makeFurnitureMaterials } from './furnitureMaterials.js';
import { furnishingColor, productOf, products, roundRugId, rugToneOf } from './productCatalog.js';

function shade(color, value) {
  return new THREE.Color(color).multiplyScalar(value).getHex();
}

function upholsteredPad(part, fabric, thread, x, y, z, w, h, d, { pitch = 0, yaw = 0, pillow = false } = {}) {
  part.put(fabric, cushion(w, h, d, pillow), x, y, z, pitch, yaw);
  const edge = pillow ? 1 : .984;
  const offset = pillow ? 0 : h * .36;
  const radius = Math.min(w, d) * (pillow ? .16 : .105);
  part.put(thread, piping(w * edge, d * edge, radius, pillow ? .0022 : .0028),
    x + offset * Math.sin(pitch) * Math.sin(yaw), y + offset * Math.cos(pitch),
    z + offset * Math.sin(pitch) * Math.cos(yaw), pitch, yaw);
}

function sofa(part, { w, d, h, color, model, get, bodyFinish = 'fabric' }) {
  const fabric = get(color, bodyFinish), seam = get(shade(color, .80), bodyFinish);
  const frame = get(shade(color, .87), bodyFinish), foot = get(bodyFinish === 'leather' ? '#3b2a1f' : '#39352f', bodyFinish === 'leather' ? 'wood' : 'rubber');
  const arm = model === 'kivik' ? .245 : w * .09;
  const span = w - 2 * arm;
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) part.box(foot, side * (w / 2 - .13), .033, end * (d / 2 - .105), .075, .066, .067);
    const x = side * (w - arm) / 2;
    part.put(fabric, loft([[.046, arm * .96, d - .015], [.065, arm, d], [.50, arm, d],
      [.533, arm * .985, d - .006], [.545, arm * .88, d - .028]], .028), x, 0, 0);
    part.put(seam, piping(arm * .985, d - .006, .028, .002), x, .533, 0);
    part.put(seam, piping(arm - .047, .451, .025, .0017), x, .291, d / 2, Math.PI / 2);
  }
  part.box(frame, 0, .174, .005, span + .025, .242, d - .016, .018);
  part.box(frame, 0, .411, -d / 2 + .072, span + .04, .67, .144, .036);
  const count = model === 'kivik' ? 2 : 3;
  const seatWidth = span / count - .009;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * span / count;
    upholsteredPad(part, fabric, seam, x, .365, .061, seatWidth, .173, d * .855);
    upholsteredPad(part, fabric, seam, x, h - .223, -d * .293, seatWidth + .006, .18, .462,
      { pitch: Math.PI / 2 - .20 });
  }
}

function bed(part, { w, d, h, color, model, get }) {
  const frame = get(color, model === 'malm' ? 'paint' : 'wood');
  const linen = get('#f6f0e5', 'fabric'), edge = get('#d6cfc1', 'fabric');
  const sage = get('#98aa9b', 'fabric'), reverse = get('#c3cec0', 'fabric');
  const head = .068, foot = .055;
  part.box(frame, 0, h / 2, (head - d) / 2, w, h, head, .003);
  part.box(frame, 0, .19, (d - foot) / 2, w, .38, foot, .003);
  for (const side of [-1, 1]) {
    part.box(frame, side * (w / 2 - .024), .281, (head - foot) / 2, .048, .198, d - head - foot);
  }
  part.box(get('#796b59'), 0, .267, 0, w - .085, .04, d - head - foot);
  const mw = w - .134, md = d - head - foot;
  part.box(linen, 0, .409, .007, mw, .248, md, .045);
  for (const y of [.323, .51]) part.put(edge, piping(mw - .006, md - .006, .048, .0028), 0, y, .007);
  for (const side of [-1, 1]) {
    upholsteredPad(part, linen, edge, side * mw * .247, .608, -d * .362 + side * .009,
      mw * .458, .172, .412, { pillow: true, yaw: side * .044 });
  }
  const headZ = -d * .22, footZ = .007 + md / 2;
  part.put(sage, duvet(mw, headZ, footZ, .566, .17, 1), 0, 0, 0);
  part.put(reverse, duvet(mw, headZ, footZ, .566, 0, .17), 0, 0, 0);
}

function stenared(part, { w, d, h, color, get }) {
  const quartz = get(color, 'quartz'), bamboo = get('#d4a574', 'bamboo');
  const glides = get('#c0ac8c', 'rubber');
  const frameTop = h - .016, railHeight = .052, shoulder = .047;
  const legX = w / 2 - .092, legZ = d / 2 - .077;
  // 석영판 아랫모서리의 사선과 윗모서리의 작은 라운드를 따로 잡는다.
  part.put(quartz, loft([[frameTop, w - .012, d - .012], [h - .008, w, d],
    [h - .0015, w, d], [h, w - .003, d - .003]], .019), 0, 0, 0);

  function rail(length, x, z, yaw) {
    // 세로결을 가진 재목을 눕혀 가로대 양 방향 모두 긴 변을 따라 결이 흐른다.
    const board = new THREE.BoxGeometry(.021, length, railHeight);
    part.put(bamboo, board, x, frameTop - railHeight / 2, z, Math.PI / 2, yaw);
  }
  for (const side of [-1, 1]) {
    rail(2 * legX - shoulder + .004, 0, side * legZ, Math.PI / 2);
    rail(2 * legZ - shoulder + .004, side * legX, 0, 0);
    for (const end of [-1, 1]) {
      const dx = side * .059, dz = end * .047;
      const leg = loft([[.003, .029, .029, dx, dz], [frameTop, shoulder, shoulder]], .003);
      part.put(bamboo, leg, side * legX, 0, end * legZ);
      part.put(glides, new THREE.CylinderGeometry(.013, .013, .003, 16),
        side * legX + dx, .0015, end * legZ + dz);
    }
  }
}

function table(part, { w, h, d, color, model, get }) {
  if (model === 'gladom') {
    const steel = get(color, 'satin');
    part.put(steel, turnedProfile([[0, .495], [.213, .495], [.222, .499], [.225, .507], [.225, h - .002],
      [.223, h], [.221, h - .002], [.221, .509], [.217, .503], [.212, .501], [0, .501]]), 0, 0, 0);
    for (const dir of [-1, 1]) {
      const r = .148;
      part.leg(steel, [-r, .009, -dir * r], [r, .009, dir * r], .007, .007);
      for (const side of [-1, 1]) {
        part.leg(steel, [side * r, .006, side * dir * r], [side * r, .497, side * dir * r], .007, .007);
      }
    }
    return;
  }
  if (model === 'lack') {
    const paint = get(color);
    const top = .05, leg = .052;
    part.box(paint, 0, h - top / 2, 0, w, top, d);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      part.box(paint, side * (w / 2 - leg / 2 - .005), (h - top) / 2, end * (d / 2 - leg / 2 - .005),
        leg, h - top, leg);
    }
    part.box(get(shade(color, .92)), 0, h * .425, 0, w - .069, .018, d - .069);
    return;
  }
  const top = get(shade(color, 1.15), 'wood'), underside = get(shade(color, .92), 'wood');
  part.put(top, loft([[h - .031, w - .029, d - .029], [h - .012, w - .002, d - .002],
    [h - .003, w, d], [h, w - .004, d - .004]], .043), 0, 0, 0);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const x = side * (w / 2 - .105), z = end * (d / 2 - .084);
    part.box(underside, x, h - .038, z, .111, .033, .091, .012);
    part.leg(top, [x + side * .059, .002, z + end * .043], [x, h - .026, z], .0175, .032);
  }
}

function desk(part, { w, d, h, color, model, get }) {
  const paint = get(color, model === 'micke' ? 'paint' : 'wood');
  const interior = get(shade(color, .72)), frame = get(model === 'micke' ? '#e3e4de' : '#58574e', 'satin');
  const top = .027, front = d / 2, pedestal = w * .295, left = -w / 2;
  if (model !== 'micke') {
    part.box(paint, 0, h - top / 2, 0, w, top, d, .008);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      part.box(frame, side * (w / 2 - .052), (h - top) / 2, end * (front - .052), .036, h - top, .036);
    }
    part.box(interior, w * .24, h - .09, 0, w * .32, .135, d * .83);
    part.box(paint, w * .24, h - .096, d * .424, w * .314, .101, .017);
    return;
  }
  const holeX = w * .116, holeZ = -d * .35;
  part.put(paint, deskTop(w, top, d, holeX, holeZ, .032), 0, h - top / 2, 0);
  part.put(frame, new THREE.TorusGeometry(.0318, .0015, 6, 32), holeX, h - .001, holeZ, Math.PI / 2);
  // 배선 트레이와 수납장 반대쪽의 사각 강철 프레임.
  part.box(interior, 0, h - .112, -d * .35, w - .039, .016, d * .285);
  part.box(paint, 0, h - .087, -d / 2 + .012, w - .039, .123, .018);
  const steelWidth = .026, legX = w / 2 - steelWidth / 2 - .001;
  for (const z of [-1, 1]) part.box(frame, legX, (h - top) / 2, z * (front - .015), steelWidth, h - top, .026);
  part.box(frame, legX, .013, 0, steelWidth, .026, d - .005);
  for (const x of [left + .009, left + pedestal - .009]) {
    part.box(paint, x, (h - top) / 2, 0, .018, h - top, d - .004);
  }
  const cabinetX = left + pedestal / 2, drawerX = left + (w + pedestal) / 2 - .011;
  part.box(interior, cabinetX, (h - top) / 2, front - .044, pedestal - .036, h - top, .019);
  part.box(paint, cabinetX, .026, 0, pedestal - .034, .052, d - .043);
  part.box(paint, cabinetX, .332, front - .010, pedestal - .041, .548, .019);
  part.box(paint, cabinetX, h - .076, front - .010, pedestal - .041, .089, .019);
  const drawerWidth = w - pedestal - .04, drawerDepth = d * .65;
  const drawerZ = front - .022 - drawerDepth / 2, drawerBottom = h - .14;
  part.box(interior, drawerX, drawerBottom + .006, drawerZ, drawerWidth, .012, drawerDepth);
  for (const side of [-1, 1]) {
    part.box(interior, drawerX + side * (drawerWidth - .014) / 2, drawerBottom + .049, drawerZ, .014, .098, drawerDepth);
  }
  part.box(interior, drawerX, drawerBottom + .049, drawerZ - drawerDepth / 2 + .007, drawerWidth - .028, .098, .014);
  part.box(paint, drawerX, h - .088, front - .010, w - pedestal - .035, .103, .019);
}

function pull(part, material, x, y, z, length) {
  for (const s of [-1, 1]) part.box(material, x, y + s * (length / 2 - .013), z + .008, .013, .018, .024);
  part.box(material, x, y, z + .025, .018, length, .014, .004);
}

function closet(part, { w, h, d, color, model, get }) {
  const paint = get(color), recessed = get(shade(color, .92));
  const count = model === 'brimnes' ? 3 : 2, mirror = get('#e5ebea', 'mirror');
  const handle = get(model === 'brimnes' ? '#c9c9bb' : '#756c5c', 'satin');
  const front = d / 2 - .035, bodyDepth = d - .057, rail = .043;
  const top = .025, kick = .065, doorHeight = h - top - kick - .012;
  const cy = kick + .006 + doorHeight / 2, step = (w - .035) / count;
  part.box(get(shade(color, .75)), 0, kick / 2, -.017, w - .043, kick, bodyDepth - .045);
  part.box(recessed, 0, (h - top + kick) / 2, -d / 2 + bodyDepth / 2, w - .006, h - top - kick, bodyDepth);
  part.box(paint, 0, h - top / 2, -.014, w, top, d - .028);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * step, dw = step - .004;
    const panel = model === 'brimnes' && i === 1 ? mirror : recessed;
    part.box(panel, x, cy, front - .014, dw, doorHeight, .022);
    for (const side of [-1, 1]) {
      part.box(paint, x + side * (dw - rail) / 2, cy, front - .006, rail, doorHeight, .016);
      part.box(paint, x, cy + side * (doorHeight - rail) / 2, front - .006, dw - 2 * rail, rail, .016);
    }
    pull(part, handle, x + (i === 0 ? 1 : -1) * (dw / 2 - rail * .61), cy, front, .173);
  }
}

function consoleUnit(part, { w, d, h, color, model, get }) {
  const paint = get(color), inside = get(shade(color, .87)), feet = get('#797568', 'rubber');
  const t = .021, base = .013, back = -d / 2 + .014;
  for (const x of [-w / 2 + .043, 0, w / 2 - .043]) for (const z of [-d / 2 + .044, d / 2 - .044]) {
    part.box(feet, x, base / 2, z, .033, base, .032);
  }
  if (model === 'besta') part.put(paint, mediaTop(w, t, d), 0, h - t / 2, 0);
  else part.box(paint, 0, h - t / 2, 0, w, t, d);
  part.box(paint, 0, base + t / 2, 0, w, t, d);
  const count = model === 'besta' ? 3 : 2;
  const cy = (h + base) / 2, opening = h - base - 2 * t, bay = (w - t) / count;
  for (let i = 0; i <= count; i++) part.box(paint, (i - count / 2) * bay, cy, 0, t, opening, d);
  const bore = new THREE.CircleGeometry(.0023, 8), pin = get('#939085');
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * bay;
    if (model !== 'besta') {
      part.box(paint, x, cy, d / 2 - .012, bay - t - .004, opening - .005, .021);
      part.box(feet, x, h - .051, d / 2, .092, .009, .008);
      part.box(inside, x, cy, back, bay - t, opening, .009);
      continue;
    }
    // 뒤판 아래쪽에 케이블이 지나갈 공간을 남긴다.
    const slot = .09, slotHeight = .035, sidePanel = (bay - t - slot) / 2;
    part.box(inside, x, cy + slotHeight / 2, back, bay - t, opening - slotHeight, .009);
    for (const side of [-1, 1]) {
      part.box(inside, x + side * (sidePanel + slot) / 2, base + t + slotHeight / 2, back, sidePanel, slotHeight, .009);
      const faceX = x + side * ((bay - t) / 2 - .0004);
      for (const z of [-d * .34, d * .34]) for (let row = 0; row < 7; row++) {
        part.put(pin, bore, faceX, base + t + .068 + row * .032, z, 0, -side * Math.PI / 2);
      }
    }
  }
}

// 책등 색은 서재 톤에 맞춘 낮은 채도의 팔레트에서 고르고, 같은 시드로 항상 같은 책장을 만든다.
const bookColors = ['#7b3b2c', '#2f4a3f', '#c9b48f', '#3d4a5c', '#e6dcc8', '#8a6a3f', '#4f3a33', '#a2856a', '#1f2a2c', '#b9603f'];

function books(part, get, { left, right, bottom, height, back, depth, seed }) {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  let x = left + .006;
  while (x < right - .03) {
    if (random() < .08) { x += .04 + random() * .05; continue; }
    if (random() < .1) {
      // 눕혀 쌓은 책 몇 권
      const width = .2 + random() * .05;
      if (x + width > right) break;
      let y = bottom;
      for (let i = 0, count = 3 + Math.floor(random() * 3); i < count; i++) {
        const thick = .018 + random() * .02, deep = depth * (.72 + random() * .2);
        part.box(get(bookColors[Math.floor(random() * bookColors.length)], 'paint'), x + width / 2, y + thick / 2, back + deep / 2, width - random() * .03, thick, deep, .002);
        y += thick;
      }
      x += width + .01;
      continue;
    }
    const thick = .018 + random() * .03, tall = height * (.62 + random() * .3), deep = depth * (.7 + random() * .25);
    if (x + thick > right) break;
    part.box(get(bookColors[Math.floor(random() * bookColors.length)], 'paint'), x + thick / 2, bottom + tall / 2, back + deep / 2, thick - .001, tall, deep, .002);
    x += thick;
  }
}

function shelf(part, { w, d, h, color, model, get, bodyFinish = 'paint', withBooks }) {
  const paint = get(color, bodyFinish), inside = get(shade(color, .86), bodyFinish);
  const open = model !== 'billy', t = open ? .037 : .018, kick = open ? 0 : .075;
  for (const x of [-1, 1]) part.box(paint, x * (w - t) / 2, h / 2, 0, t, h, d);
  for (const y of [kick + t / 2, h - t / 2]) part.box(paint, 0, y, 0, w - 2 * t, t, d);
  if (open) {
    // 칼락스는 약 33 cm 정사각 칸. 77 × 77은 2 × 2칸, 눕힌 147 × 77은 4 × 2칸이 된다.
    const iw = w - 2 * t, ih = h - 2 * t, divider = .016;
    const cols = Math.max(1, Math.round(iw / .35)), rows = Math.max(1, Math.round(ih / .35));
    const px = (iw + divider) / cols, py = (ih + divider) / rows;
    for (let i = 1; i < cols; i++) part.box(paint, -iw / 2 + i * px - divider / 2, h / 2, 0, divider, ih, d);
    for (let j = 1; j < rows; j++) part.box(paint, 0, t + j * py - divider / 2, 0, iw, divider, d);
    if (!withBooks) return;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const index = r * cols + c;
      if (index % 5 === 3) continue;  // 몇 칸은 비워 소품 자리로 둔다.
      const left = -iw / 2 + c * px;
      books(part, get, { left, right: left + px - divider, bottom: t + r * py, height: py - divider - .02,
        back: -d / 2 + .012, depth: d - .07, seed: 211 + index * 97 });
    }
    return;
  }
  part.box(inside, 0, h / 2, -d / 2 + .004, w - 2 * t, h - 2 * t, .008);
  part.box(paint, 0, kick / 2, d / 2 - .024, w - 2 * t, kick, .016);
  // 202 cm 빌리는 여섯 칸, 106 cm 빌리는 세 칸. 칸 높이가 약 32 cm가 되도록 선반 수를 정한다.
  const rows = Math.max(1, Math.round((h - kick - t) / .32)), pitch = (h - kick - t) / rows;
  for (let i = 1; i < rows; i++) part.box(paint, 0, kick + t / 2 + pitch * i, .002, w - 2 * t - .002, t, d - .018);
  if (!withBooks) return;
  for (let i = 0; i < rows; i++) {
    books(part, get, { left: -w / 2 + t, right: w / 2 - t, bottom: kick + t + pitch * i, height: pitch - t - .025,
      back: -d / 2 + .009, depth: d - .05, seed: 97 + i * 131 });
  }
}

// 스탠드 위의 2웨이 북쉘프 스피커. 앞면 중앙에 동축 드라이버가 있다.
function speaker(part, { w, d, h, color, get, cabinet = [200, 278, 302] }) {
  const [cw, cd, ch] = cabinet.map(value => value / 1000);
  const body = get(color, 'satin'), metal = get('#2a2b2c', 'metal'), cone = get('#b5793f', 'satin');
  const dark = get('#151617', 'rubber'), standHeight = h - ch;
  if (standHeight > .05) {
    part.box(metal, 0, .006, 0, w, .012, d, .004);
    for (const side of [-1, 1]) part.box(metal, side * .045, standHeight / 2, -.02, .036, standHeight - .02, .036, .006);
    part.box(metal, 0, standHeight - .005, 0, cw * .9, .01, cd * .8, .003);
  }
  part.box(body, 0, standHeight + ch / 2, 0, cw, ch, cd, .02);
  const front = cd / 2, cy = standHeight + ch * .5;
  part.put(dark, new THREE.CylinderGeometry(cw * .4, cw * .4, .006, 40).rotateX(Math.PI / 2), 0, cy, front + .001);
  part.put(cone, new THREE.CylinderGeometry(cw * .34, cw * .3, .012, 40).rotateX(Math.PI / 2), 0, cy, front + .003);
  part.put(metal, new THREE.SphereGeometry(cw * .085, 20, 12).scale(1, 1, .6), 0, cy, front + .006);
  part.put(dark, new THREE.CylinderGeometry(cw * .07, cw * .07, .004, 24).rotateX(Math.PI / 2), 0, standHeight + ch * .12, front + .001);
}

// 선반 위 벽에 살짝 기대어 세운 액자. 아래 앞모서리를 축으로 뒤로 6° 기운다.
function art(part, { w, d, h, color, get, palette = ['#e9e0cd', '#c58a4a', '#6f7d4f', '#2f3a3a'] }) {
  const lean = -.1, frame = get(color, color === '#2b2b2b' ? 'satin' : 'wood'), mat = get('#f4efe4', 'paint');
  const t = .028, border = .035, front = d / 2 - t / 2;
  function piece(material, x, y, z, width, height, depth) {
    const cy = y * Math.cos(lean) - z * Math.sin(lean), cz = y * Math.sin(lean) + z * Math.cos(lean);
    part.put(material, new THREE.BoxGeometry(width, height, depth), x, cy, cz, lean);
  }
  const height = h / Math.cos(lean) - .01;
  for (const side of [-1, 1]) {
    piece(frame, side * (w - border) / 2, height / 2, front, border, height, t);
    piece(frame, 0, side < 0 ? border / 2 : height - border / 2, front, w - 2 * border, border, t);
  }
  piece(mat, 0, height / 2, front - .004, w - 2 * border, height - 2 * border, .006);
  const [paper, ...blocks] = palette, iw = w - 2 * border - .09, ih = height - 2 * border - .11;
  piece(get(paper, 'paint'), 0, height / 2, front - .0005, iw, ih, .002);
  const shapes = [[-.18, .2, .42, .34], [.16, -.06, .36, .5], [-.05, -.27, .62, .16]];
  blocks.forEach((color, index) => {
    const [x, y, sw, sh] = shapes[index % shapes.length];
    piece(get(color, 'paint'), x * iw, height / 2 + y * ih, front + .0008 + index * .0004, sw * iw, sh * ih, .001);
  });
}

// 테라코타 화분에 심은 올리브나무. 가는 줄기 위로 작은 잎 덩어리를 흩어 둔다.
function plant(part, { color, get }) {
  const pot = get('#b7714c', 'paint'), soil = get('#3d2f25', 'rubber'), bark = get('#7a6a55', 'wood');
  const leaves = [get(color, 'rubber'), get(shade(color, 1.18), 'rubber'), get(shade(color, .82), 'rubber')];
  part.put(pot, turnedProfile([[0, 0], [.17, 0], [.2, .04], [.23, .42], [.245, .44], [.245, .46], [.215, .46], [.2, .43], [0, .43]]), 0, 0, 0);
  part.put(soil, new THREE.CylinderGeometry(.205, .205, .01, 32), 0, .425, 0);
  const trunk = [[0, .43, 0], [.02, .8, .01], [-.01, 1.05, -.01]];
  part.leg(bark, trunk[0], trunk[1], .026, .02);
  part.leg(bark, trunk[1], trunk[2], .02, .015);
  part.leg(bark, trunk[1], [.12, 1.12, .05], .013, .009);
  part.leg(bark, trunk[2], [-.1, 1.3, -.06], .012, .008);
  let state = 7;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const a = random() * Math.PI * 2, r = Math.sqrt(random()) * .25, y = 1.02 + random() * .62;
    const size = .07 + random() * .06, taper = 1 - Math.max(0, y - 1.35) * 1.3;
    part.put(leaves[i % 3], new THREE.IcosahedronGeometry(size, 1).scale(1.25, .8, 1.1),
      Math.cos(a) * r * taper, y, Math.sin(a) * r * taper, random() * .6, random() * 3);
  }
}

// 가장자리를 살짝 눌러 둥글린 울 러그.
function rug(part, { w, d, h, color, get }) {
  part.box(get(color, 'fabric'), 0, h / 2, 0, w, h, d, Math.min(h / 2, .005));
  part.box(get(shade(color, .9), 'fabric'), 0, h + .0004, 0, w - .12, .0008, d - .12, .0003);
}

function drawers(part, { w, d, h, color, get }) {
  const paint = get(color), recess = get(shade(color, .55));
  const t = .016, kick = .022, front = d / 2;
  for (const side of [-1, 1]) part.box(paint, side * (w - t) / 2, h / 2, 0, t, h, d);
  for (const y of [kick, h - t / 2]) part.box(paint, 0, y, 0, w - 2 * t, t, d);
  part.box(recess, 0, h / 2, -.009, w - 2 * t, h - 2 * t, d - .043);
  let bottom = kick + t / 2;
  for (const fraction of [.23, .23, .23, .155, .155]) {
    const height = (h - t - kick - t / 2) * fraction, half = (w - 2 * t - .005) / 2;
    const face = new THREE.Shape();
    face.moveTo(-half, 0); face.lineTo(half, 0); face.lineTo(half, height - .004);
    face.lineTo(half * .52, height - .004);
    face.bezierCurveTo(half * .32, height - .004, half * .34, height - .03, half * .16, height - .03);
    face.lineTo(-half * .16, height - .03);
    face.bezierCurveTo(-half * .34, height - .03, -half * .32, height - .004, -half * .52, height - .004);
    face.lineTo(-half, height - .004); face.closePath();
    part.put(paint, new THREE.ExtrudeGeometry(face, { depth: t, bevelEnabled: false, curveSegments: 12 }), 0, bottom, front - t - .001);
    bottom += height;
  }
}

const builders = { sofa, bed, table, desk, closet, console: consoleUnit, chair, shelf, drawers, lamp, speaker, rug, art, plant };
const productDesigns = {
  [roundRugId]: roundRug,
  stenared, holmerud, 'denton-85': denton85, 'linton-85': linton85, 'leak-stereo-130': leakStereo130,
  'bespoke-kitchen-fit': kitchenFit, 'bespoke-onebody': onebody, 'bespoke-steam': jetBot,
  'bespoke-dishwasher': bespokeDishwasher, [fridgeSetId]: bespokeFridgeSet,
};
const referenceSizes = new Map();
for (const product of Object.values(products)) {
  if (!referenceSizes.has(product.type)) referenceSizes.set(product.type, product.size);
}

export function makeFurnitureModels() {
  let materials;
  const templates = new Map();
  const doorsByInstance = new Map();
  function updateRugTone(root, item) {
    const { color } = rugToneOf(item);
    if (root.userData.rugColor === color) return;
    for (const mesh of root.children) {
      const finish = mesh.material.name;
      if (finish === 'rugPile' || finish === 'rugYarn') mesh.material = materials.get(color, finish);
    }
    root.userData.rugColor = color;
  }
  function release(root) {
    const doors = doorsByInstance.get(root);
    if (!doors) return;
    for (const material of doors) material.dispose();
    doorsByInstance.delete(root);
  }
  return {
    create(item) {
      const product = productOf(item);
      const build = productDesigns[product?.model] ?? builders[item.type];
      if (!build) return undefined;
      const key = product ? item.productId : item.type;
      if (!templates.has(key)) {
        materials ??= makeFurnitureMaterials();
        const [w, d, h] = (product?.size ?? referenceSizes.get(item.type)).map(value => value / 1000);
        const part = furnitureParts();
        const model = build(part, { w, d, h, color: furnishingColor(item), model: product?.model, product,
          bodyFinish: product?.bodyFinish, frame: product?.frameColor, withBooks: product?.books, cabinet: product?.cabinet, stand: product?.stand, palette: product?.art,
          get: materials.get, label: materials.label });
        templates.set(key, model ?? part.finish());
      }
      const root = templates.get(key).clone();
      if (build === roundRug) updateRugTone(root, item);
      if (product?.removableGrille) setSpeakerOptions(root, item, product);
      if (build === onebody) fitOnebodyDoors(root, item, product.size);
      if (build === bespokeFridgeSet) {
        const doors = makeDoorMaterials(root);
        doorsByInstance.set(root, doors);
        setDoorColors(doors, item);
      }
      return root;
    },
    updateDoorColors(root, item) {
      const doors = doorsByInstance.get(root);
      if (doors) setDoorColors(doors, item);
    },
    release, updateRugTone,
    setLightOn(root, on) {
      for (const mesh of root.children) {
        if (mesh.isMesh) mesh.material = materials.powered(mesh.material, on);
      }
    },
    dispose() {
      for (const root of doorsByInstance.keys()) release(root);
      const geometries = new Set();
      for (const template of templates.values()) template.traverse(node => { if (node.isMesh) geometries.add(node.geometry); });
      for (const geometry of geometries) geometry.dispose();
      templates.clear();
      materials?.dispose();
    },
  };
}
