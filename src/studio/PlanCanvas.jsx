import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { finishes84b, finishSampleUrl, roomFinishes } from '../finishSchedule84b.js';
import { balconyDoor, bathServiceBoundary, bathrooms, doorLeaves, doors, facadeOpenings, interiorWalls, kitchenWallCabinets, kitchenWorktop, kitchenWorktopOutline, outline, perimeterWalls, powderVanity, rooms, shoeCabinet, showerScreenLayout, storageLayouts, structure } from '../floorPlan84b.js';
import { fixedFixtures, fridgeBayRect, itemContains, limits, patchFurniture, placementWarnings, planOrder, pointInBoundary } from './layout.js';
import { furnishingColor, productOf } from './productCatalog.js';
import { jatteboModule } from './jatteboCovers.js';
import { columnCenter, columnWidth, doorColor, fridgeSetSize } from './bespokeColumns.js';

const CENTER = [5.2, 7.69];
const upperRails = storageLayouts.flatMap(rack => rack.parts.filter(part => part.kind === 'rail' && part.bottom >= structure.cutHeight));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function polygon(context, points, fill, stroke) {
  context.beginPath();
  points.forEach(([x, z], index) => index ? context.lineTo(x, z) : context.moveTo(x, z));
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.stroke();
  }
}

function rectangle(context, [x1, z1, x2, z2], fill, stroke) {
  context.fillStyle = fill;
  context.fillRect(x1, z1, x2 - x1, z2 - z1);
  if (stroke) {
    context.strokeStyle = stroke;
    context.strokeRect(x1, z1, x2 - x1, z2 - z1);
  }
}

function drawKitchen(context) {
  context.save();
  context.lineWidth = .018;
  const counter = new URLSearchParams(location.search).get('finish') === 'basic' ? finishes84b.basicWorktop : finishes84b.worktop;
  polygon(context, kitchenWorktopOutline, counter.color, '#ada496');
  const [sx, sz, ex, ez] = kitchenWorktop.sink;
  context.beginPath();
  context.roundRect(sx, sz, ex - sx, ez - sz, .040);
  context.fillStyle = '#ced0cb';
  context.fill();
  context.strokeStyle = '#808882';
  context.stroke();
  context.beginPath();
  context.arc((sx + ex) / 2, ez - .21, .048, 0, Math.PI * 2);
  context.stroke();
  const { rect, glassColor, markingColor, zones } = kitchenWorktop.cooktop;
  const [x1, z1, x2, z2] = rect;
  rectangle(context, rect, glassColor);
  context.strokeStyle = markingColor;
  context.lineWidth = .012;
  for (const [u, v, r] of zones) {
    context.beginPath();
    context.arc(x1 + u * (x2 - x1), z1 + v * (z2 - z1), r, 0, Math.PI * 2);
    context.stroke();
  }
  context.lineWidth = .018;
  context.strokeStyle = '#897669';
  context.setLineDash([.068, .044]);
  for (const { face, rect: [left, back, right, front] } of kitchenWallCabinets.runs) {
    context.beginPath();
    context.moveTo(left, back);
    context.lineTo(face === 'west' ? left : right, face === 'west' ? front : back);
    context.stroke();
  }
  context.restore();
}

function drawDoor(context, { x, z, width, closedAngle, openAngle }) {
  context.beginPath();
  context.moveTo(x, z);
  context.arc(x, z, width, closedAngle, openAngle, openAngle < closedAngle);
  context.closePath();
  context.fillStyle = '#b7a58a20';
  context.fill();
  context.strokeStyle = '#9e8f79';
  context.lineWidth = .025;
  context.stroke();
}

function drawShoeCabinet(context, scale) {
  const [left, back, right, front] = shoeCabinet.rect;
  context.save();
  context.lineWidth = .016;
  rectangle(context, shoeCabinet.rect, finishes84b.cabinetPet.color, '#a09a90');
  for (const panel of shoeCabinet.panels) rectangle(context, panel, '#e5e1da', '#938e84');
  if ((front - back) * scale >= 10) {
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '500 .22px system-ui, sans-serif';
    context.fillStyle = '#58594f';
    context.fillText('신발장', (left + right) / 2, (back + front) / 2);
  }
  context.restore();
}

function drawBath(context, bath) {
  const sign = bath.plumbingX < bath.oppositeX ? 1 : -1;
  const width = Math.abs(bath.plumbingX - bath.oppositeX);
  const inset = Math.abs(bath.wetWallX - bath.plumbingX);
  context.save();
  context.translate(bath.plumbingX, bath.backZ);
  context.scale(sign, 1);
  context.lineWidth = .024;
  function fixture(x, z, w, d, r, fill) {
    context.beginPath();
    context.roundRect(x, z, w, d, r);
    context.fillStyle = fill;
    context.fill();
    context.stroke();
  }
  const wetDepth = bath.stepZ - bath.backZ;
  context.strokeStyle = '#9f9487';
  rectangle(context, [0, wetDepth, .185, bath.entryZ - bath.backZ], '#c4b7a6');
  fixture(.101, 1.016, .439, .521, .045, '#fffaf2');
  fixture(.197, 1.043, .317, .467, .083, '#e9e1d6');
  if (bath.fixture === 'tub') {
    rectangle(context, [inset, 0, width, wetDepth], '#fcf8f1');
    fixture(inset + .06, .06, width - inset - .13, wetDepth - .12, .11, '#e5ded2');
    fixture(.106, 1.85, .18, .35, .035, '#fffaf2');
    fixture(.265, 1.833, .47, .384, .15, '#fffaf2');
  } else {
    fixture(.105, 1.825, .635, .40, .15, '#fffaf2');
    fixture(.110, 1.85, .196, .35, .037, '#f5efe5');
    const { start, end, hinge, z, tipX, tipZ } = showerScreenLayout(bath);
    rectangle(context, [inset + .16, .58, inset + .30, .72], '#928b82');
    context.lineWidth = .025;
    context.strokeStyle = '#77918d';
    context.beginPath();
    context.moveTo(start, z);
    context.lineTo(end, z);
    context.moveTo(hinge, z);
    context.lineTo(tipX, tipZ);
    context.stroke();
  }
  context.restore();
}

function traceLeftChaise(context, w, d, shortDepth, gap = 0) {
  const left = -w / 2 - gap, right = w / 2 + gap, rear = -d / 2 - gap;
  const front = d / 2 + gap, step = d * (shortDepth - .5) + gap;
  context.moveTo(left, rear); context.lineTo(right, rear); context.lineTo(right, step);
  context.lineTo(gap, step); context.lineTo(gap, front); context.lineTo(left, front); context.closePath();
}

function traceCapsule(context, w, d, product, gap = 0) {
  const endRadius = w * product.size[1] / (2 * product.size[0]);
  context.roundRect(-w / 2 - gap, -d / 2 - gap, w + 2 * gap, d + 2 * gap, { x: endRadius + gap, y: d / 2 + gap });
}

function drawFurniture(context, item, active, warning, scale) {
  const w = item.width / 1000, d = item.depth / 1000;
  const x = -w / 2, z = -d / 2;
  const product = productOf(item), model = product?.model;
  const terminalDepth = product?.removableGrille ? d * (1 - product.cabinet[1] / product.size[1]) : 0;
  const accent = warning ? '#a6402d' : active ? '#2d604f' : '#414d43';
  context.save();
  context.translate(item.x / 1000, item.z / 1000);
  context.rotate(item.rotation * Math.PI / 180);
  context.beginPath();
  if (product?.shape === 'round' || ['nessino', 'gladom', 'castore', 'olive-tree'].includes(model)) context.ellipse(0, 0, w / 2, d / 2, 0, 0, Math.PI * 2);
  else if (product?.shape === 'capsule') traceCapsule(context, w, d, product);
  else if (item.type === 'lamp' && product?.baseOffsetX != null) {
    const [width, depth] = product.size, diameter = product.baseDiameter ?? depth;
    context.ellipse(w * product.baseOffsetX / width, 0, w * diameter / (2 * width), d * diameter / (2 * depth), 0, 0, Math.PI * 2);
  }
  else if (model === 'jattebo') traceLeftChaise(context, w, d, product.footprint[1].depth);
  else if (model === 'holmerud') context.rect(x, z, w, d);
  else if (model === 'leak-stereo-130') {
    const depth = product.cabinet[1] / product.size[1];
    context.rect(x, d * (product.baseOffsetZ / product.size[1] - depth / 2), w, d * depth);
  }
  else if (terminalDepth > 0) {
    context.roundRect(x, z + terminalDepth, w, d - terminalDepth, .007 * Math.min(w, d));
  } else context.roundRect(x, z, w, d, model === 'stenared' ? .025 * Math.min(w, d) : Math.min(.07, w / 4, d / 4));
  context.fillStyle = furnishingColor(item);
  context.fill();
  context.strokeStyle = accent;
  context.lineWidth = (active ? 2 : 1) / scale;
  context.stroke();
  const detail = '#fff7e88c';
  function panel(cx, cz, width, depth, radius, fill, stroke = '#434a404a') {
    context.beginPath();
    context.roundRect((cx - width / 2) * w, (cz - depth / 2) * d, width * w, depth * d, radius * Math.min(w, d));
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = stroke;
    context.lineWidth = .85 / scale;
    context.stroke();
  }
  if (model === 'jattebo') {
    const [width, depth] = product.size, arm = jatteboModule.armWidth / width;
    const short = product.footprint[1].depth, reach = jatteboModule.seatDepth / depth, back = short - reach;
    panel(-.5 + arm / 2, (short - 1) / 2, arm - .002, short - .002, .021, '#ffffff12');
    panel((arm - .5) / 2, (back - 1) / 2, .5 - arm - .002, back - .002, .021, '#ffffff1f');
    panel(.25, (back - 1) / 2, .498, back - .002, .021, '#ffffff1f');
    panel(.25, short - .5 - reach / 2, .497, reach - .003, .025, '#ffffff19');
    const inner = (-.5 + arm) * w, step = (short - .5) * d, seatRear = (back - .5) * d;
    polygon(context, [[inner, seatRear], [0, seatRear], [0, -z], [x, -z], [x, step], [inner, step]], '#ffffff19', '#434a404a');
  } else if (item.type === 'sofa') {
    const arm = model === 'kivik' ? 245 / product.size[0] : .09;
    const seats = model === 'kivik' ? 2 : 3;
    const span = 1 - 2 * arm;
    for (const side of [-1, 1]) panel(side * (.5 - arm / 2), 0, arm - .008, .98, .035, '#ffffff16');
    for (let seat = 0; seat < seats; seat++) {
      const cx = ((seat + .5) / seats - .5) * span, width = span / seats - .008;
      panel(cx, .125, width, .72, .07, '#ffffff26');
      panel(cx, -.325, width, .244, .056, '#ffffff37');
    }
  } else if (item.type === 'bed') {
    panel(0, .008, .926, .924, .036, '#eee8da');
    for (const side of [-1, 1]) panel(side * .227, -.355 + side * .005, .418, .17, .049, '#faf5e9');
    panel(0, .125, .958, .704, .043, '#9eafa0');
    panel(0, -.165, .957, .123, .029, '#c3cec0');
  } else if (item.type === 'table' || model === 'esel-stool') {
    if (model === 'stockholm-glass-table') {
      context.beginPath();
      context.ellipse(0, 0, w * .481, d * .481, 0, 0, Math.PI * 2);
      context.fillStyle = '#e8e9df';
      context.fill();
      context.moveTo(-w * .476, 0); context.lineTo(w * .476, 0);
      context.moveTo(0, -d * .476); context.lineTo(0, d * .476);
      context.strokeStyle = '#ac8c5f';
      context.lineWidth = 1 / scale;
      context.stroke();
    } else if (model === 'gladom') {
      context.beginPath();
      context.ellipse(0, 0, w * .45, d * .45, 0, 0, Math.PI * 2);
      context.strokeStyle = '#ffffff80';
      context.lineWidth = .85 / scale;
      context.stroke();
    } else if (model === 'lack') {
      panel(0, 0, .981, .971, .008, '#ffffff24');
    } else if (model === 'stenared') {
      context.fillStyle = '#8e8a812e';
      for (let i = 1; i <= 32; i++) {
        const u = (i * .618 % 1 - .5) * .95, v = (i * i * .414 % 1 - .5) * .93;
        context.fillRect(u * w, v * d, .006 * w, .003 * d);
      }
    } else {
      context.save();
      context.clip();
      context.beginPath();
      context.roundRect(-w * .486, -d * .474, w * .972, d * .948, .04 * Math.min(w, d));
      context.clip();
      context.strokeStyle = '#775c3d48';
      context.lineWidth = .65 / scale;
      for (let i = 0; i < 6; i++) {
        const at = (i / 6 - .41) * d;
        context.beginPath();
        context.moveTo(x, at);
        context.bezierCurveTo(-w * .17, at - .09 * d, .14 * w, at + .075 * d, -x, at - .012 * d);
        context.stroke();
      }
      context.restore();
    }
  } else if (item.type === 'desk') {
    rectangle(context, [x, .442 * d, -x, .465 * d], '#777a6959');
    if (model === 'micke') {
      rectangle(context, [-.208 * w, .442 * d, -.198 * w, -z], '#737768');
      context.beginPath();
      context.arc(.116 * w, -.35 * d, .049 * Math.min(w, d), 0, Math.PI * 2);
      context.fillStyle = '#676b60';
      context.fill();
    }
  } else if (item.type === 'closet' || item.type === 'console') {
    const bays = model === 'brimnes' || model === 'besta' ? 3 : 2;
    for (let i = 0; i < bays; i++) {
      const cx = (i + .5) / bays - .5;
      const finish = model === 'brimnes' && i === 1 ? '#b6c8c4' : '#e2dfcd';
      panel(cx, .427, .98 / bays, .112, .004, finish);
    }
  } else if (item.type === 'rug') {
    if (product?.shape === 'round') {
      context.beginPath();
      for (let i = 0; i < 120; i++) {
        const r = Math.sqrt((i + .5) / 120) * .482, angle = i * 2.399963;
        const px = r * Math.cos(angle) * w, pz = r * Math.sin(angle) * d;
        context.moveTo(px, pz); context.lineTo(px + .009 * w, pz + .006 * d * Math.sin(6 * px + 4 * pz));
      }
      context.strokeStyle = '#77695340'; context.lineWidth = .7 / scale; context.stroke();
    } else panel(0, 0, 1 - .12 / w, 1 - .12 / d, .01, '#ffffff1c', '#7d6b4f40');
  } else if (model === 'leak-stereo-130') {
    const [width, depth] = product.size, v = product.vent, sx = w / width, sz = d / depth;
    panel(0, v.z / depth, v.width / width, v.depth / depth, .012, '#343538');
    const rowStep = v.rowPitch * sz * scale < 1.4 ? 3 : 1;
    for (let col = 0; col < v.columns; col++) {
      const cx = (col - (v.columns - 1) / 2) * v.columnPitch;
      for (let row = 0; row < v.rows; row += rowStep) {
        const cz = v.z + (row - (v.rows - rowStep) / 2) * v.rowPitch;
        const slot = [(cx - v.slotWidth / 2) * sx, (cz - v.slotDepth / 2) * sz, (cx + v.slotWidth / 2) * sx, (cz + v.slotDepth / 2) * sz];
        rectangle(context, slot, '#18191b');
      }
    }
    const front = product.baseOffsetZ + product.cabinet[1] / 2, back = front - product.cabinet[1];
    for (const cx of [-103, 103]) rectangle(context, [(cx - 17) * sx, front * sz, (cx + 17) * sx, d / 2], '#bcbabc');
    for (const cx of [29, 64]) rectangle(context, [(cx - 6) * sx, -d / 2, (cx + 6) * sx, back * sz], '#85383c');
  } else if (terminalDepth > 0) {
    const spacing = model === 'linton-85' ? .05 : .026;
    for (const cx of [-spacing, spacing]) rectangle(context, [(cx - .027) * w, z, (cx + .027) * w, z + terminalDepth], '#999182');
    rectangle(context, [-.46 * w, d * .465, .46 * w, d * .492], item.grilleOn === false ? '#51443a' : '#373531');
  } else if (item.type === 'speaker') {
    panel(0, 0, .83, .93, .12, '#55575a');
    context.beginPath();
    context.ellipse(0, d * .42, w * .3, d * .05, 0, 0, Math.PI * 2);
    context.fillStyle = '#b5793f';
    context.fill();
  } else if (model === 'ottoman') {
    panel(0, 0, .9, .88, .12, '#ffffff22');
  } else if (item.type === 'chair') {
    panel(0, .09, model === 'poang' ? .79 : .93, .71, .09, '#ffffff35');
    panel(0, -.331, .84, model === 'poang' ? .23 : .105, .055, '#e4d4b6');
    if (model === 'poang') for (const side of [-1, 1]) panel(side * .45, -.01, .073, .74, .035, '#c5a47b');
  } else if (item.type === 'shelf' || item.type === 'drawers') {
    panel(0, .41, .96, .12, .006, '#d9d6c9');
    if (model === 'kallax') rectangle(context, [-.014 * w, .35 * d, .014 * w, .48 * d], '#85887b');
    if (model === 'alex') panel(0, .40, .35, .055, .015, '#818276');
  } else if (item.type === 'lamp') {
    const lit = item.lightOn !== false;
    function head(cx, rx, rz) {
      context.beginPath();
      context.ellipse(cx, 0, rx, rz, 0, 0, Math.PI * 2);
      context.fillStyle = lit ? '#ffdb9c' : '#999a8d';
      context.fill();
      context.strokeStyle = accent; context.lineWidth = .85 / scale; context.stroke();
    }
    if (model === 'reading-arm') {
      context.beginPath();
      context.moveTo(-w * .241, 0); context.lineTo(w * .315, 0);
      context.strokeStyle = accent; context.lineWidth = Math.max(w * .02, 1.4 / scale); context.stroke();
    }
    if (model === 'tolomeo') {
      const { pivotX, elbowX, lipX, shade: [diameter], tilt, tube } = product.pose;
      const sx = w / product.size[0], sz = d / product.size[1];
      context.beginPath();
      context.moveTo(pivotX * sx, 0); context.lineTo(elbowX * sx, 0); context.lineTo(lipX * sx, 0);
      context.strokeStyle = accent; context.lineWidth = Math.max(tube * sz, 1.4 / scale); context.stroke();
      head(lipX * sx, diameter * Math.cos(tilt) * sx / 2, diameter * sz / 2);
    } else if (model === 'tizio') {
      const [width, depth] = product.size, { elbowX, headX, head: [headLength, headWidth] } = product.pose;
      const dx = product.baseOffsetX - elbowX, dy = product.pose.pivotHeight - product.pose.elbowY;
      const ballastX = product.baseOffsetX + .211 * width * dx / Math.hypot(dx, dy);
      context.beginPath();
      for (const side of [-1, 1]) {
        context.moveTo(ballastX / width * w, side * d * .403);
        context.lineTo(elbowX / width * w, side * d * .403);
        context.moveTo(-w * .483, side * d * .335);
        context.lineTo(headX / width * w, side * d * .335);
      }
      context.strokeStyle = '#353637'; context.lineWidth = Math.max(.032 * d, .8 / scale); context.stroke();
      panel(-.489, 0, .022, .69, .011, '#494a4b');
      panel(ballastX / width, 0, .032, .82, .012, '#494a4b');
      panel((headX + .12 * headLength) / width, 0, headLength / width, headWidth / depth, .009, '#353638');
      rectangle(context, [(headX + .50 * headLength) / width * w, -d * .24,
        (headX + .60 * headLength) / width * w, d * .24], lit ? '#ffda96' : '#797a78');
    } else if (model === 'mina-l') {
      head(0, w / 2, d / 2);
    } else if (model === 'isjakt') {
      const { upper, reading } = product.heads;
      const sx = w / product.size[0], sz = d / product.size[1];
      context.beginPath();
      context.moveTo((2 * product.baseOffsetX - upper.x) * sx, 0);
      context.lineTo(reading.x * sx, 0);
      context.strokeStyle = accent; context.lineWidth = Math.max(12 * sz, 1.4 / scale); context.stroke();
      head(reading.x * sx, reading.diameter * sx / 2, reading.diameter * sz / 2 * Math.cos(reading.tilt * Math.PI / 180));
      head(upper.x * sx, upper.diameter * sx / 2, upper.diameter * sz / 2);
    } else {
      const radius = model === 'ilio' ? .15 : model === 'reading-arm' ? .185 : .31;
      const arm = model === 'reading-arm' ? .315 : 0;
      head(arm * w, w * radius, d * (model === 'reading-arm' ? .36 : radius));
    }
  } else if (item.type === 'robot') {
    rectangle(context, [x + .05 * w, z + .07 * d, -x - .05 * w, z + .48 * d], detail);
    context.beginPath();
    context.ellipse(0, d * .13, .40 * w, .35 * d, 0, 0, Math.PI * 2);
    context.fillStyle = '#615f58';
    context.fill();
  } else if (item.type === 'dishwasher') {
    panel(0, .427, .96, .098, .012, '#555a59');
    panel(.10, .427, .17, .037, .009, '#a5b2b0');
  } else if (item.type === 'plant' && product?.baseDiameter) {
    const ratio = product.baseDiameter / product.size[0];
    context.beginPath();
    context.ellipse(0, 0, w * ratio / 2, d * ratio / 2, 0, 0, Math.PI * 2);
    context.strokeStyle = detail;
    context.lineWidth = 1 / scale;
    context.stroke();
  } else if (product?.columns) {
    const width = columnWidth / fridgeSetSize[0];
    for (const [index, column] of product.columns.entries()) {
      const cx = columnCenter(index);
      panel(cx, 0, width, .99, .005, doorColor(item, column));
      panel(cx, .441, width - .004, .102, .003, doorColor(item, column));
    }
  } else if (item.type === 'fridge' || item.type === 'laundry') {
    rectangle(context, [x + .05 * w, z + .08 * d, -x - .05 * w, -z - .07 * d], detail);
    rectangle(context, [x + .04 * w, -z - .14 * d, -x - .04 * w, -z - .04 * d], '#5a625d');
    if (item.type === 'fridge') rectangle(context, [-w * .012, -z - .14 * d, w * .012, -z], '#a9ada1');
  } else {
    rectangle(context, [x + .07 * w, z + .12 * d, -x - .07 * w, -z - .12 * d], detail);
  }
  if (active) {
    context.strokeStyle = accent;
    context.lineWidth = 1 / scale;
    context.setLineDash([3 / scale, 3 / scale]);
    const gap = 5 / scale;
    if (product?.shape === 'round') {
      context.beginPath(); context.ellipse(0, 0, w / 2 + gap, d / 2 + gap, 0, 0, Math.PI * 2); context.stroke();
    } else if (product?.shape === 'capsule') {
      context.beginPath(); traceCapsule(context, w, d, product, gap); context.stroke();
    } else if (model === 'jattebo') {
      context.beginPath(); traceLeftChaise(context, w, d, product.footprint[1].depth, gap); context.stroke();
    } else context.strokeRect(x - gap, z - gap, w + gap * 2, d + gap * 2);
  }
  context.restore();
}

const roomLabelPositions = {
  'bedroom-3': [6.25, 1.55], 'bedroom-2': [6.56, 4.7], entry: [2.83, 5.76],
  corridor: [4.5, 5.9], kitchen: [7.26, 9.13], living: [6.13, 11.3],
  'bedroom-1': [1.9, 11.16], 'shared-bath': [3.01, 3.65], 'primary-bath': [2.82, 8.51],
  'bedroom-1-dressing': [1.04, 7.98], 'bedroom-2-dressing': [7.05, 6.94],
  'pantry-1': [2.71, 6.93], 'pantry-2': [5.63, 6.95], powder: [1.04, 9.78],
  utility: [9.45, 6.7], 'outdoor-unit': [.75, 14.7], balcony: [2.73, 14.62],
};

function draw(canvas, { width, height, scale, left, top }, items, selectedId, roomId, floorSamples) {
  const ratio = Math.min(window.devicePixelRatio, 2);
  const size = [Math.round(width * ratio), Math.round(height * ratio)];
  if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size;
  const context = canvas.getContext('2d');
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  context.translate(left, top);
  context.scale(scale, scale);
  context.save();
  context.shadowColor = '#364d4230';
  context.shadowBlur = 16 * ratio;
  context.shadowOffsetY = 6 * ratio;
  polygon(context, outline, '#8e9a8f');
  context.restore();
  context.lineWidth = 1 / scale;
  for (const room of rooms) {
    const { floor } = roomFinishes(room);
    const { span, color } = finishes84b[floor];
    const image = floorSamples[floor];
    const pattern = image && context.createPattern(image, 'repeat');
    if (pattern) {
      const sx = span[0] / image.width, sy = span[1] / image.height;
      const bath = bathrooms[room.id];
      const [x, z] = bath ? [bath.oppositeX, bath.backZ] : room.boundary[0];
      pattern.setTransform(new DOMMatrix(floor === 'plank' ? [0, sx, sy, 0, 0, 0] : [sx, 0, 0, sy, x, z]));
    }
    polygon(context, room.boundary, pattern || color, '#b8b8a0');
    if (room.id === roomId) polygon(context, room.boundary, '#6caa8230', '#638a70');
  }
  polygon(context, bathServiceBoundary, '#7f8d88');
  for (const rect of [...interiorWalls, ...perimeterWalls]) rectangle(context, rect, '#516156');
  for (const [rect] of [...facadeOpenings, [balconyDoor]]) {
    rectangle(context, rect, '#88a9a7');
    const [x1, z1, x2, z2] = rect;
    rectangle(context, x2 - x1 > z2 - z1 ? [x1, (z1 + z2) / 2 - .027, x2, (z1 + z2) / 2 + .027]
      : [(x1 + x2) / 2 - .027, z1, (x1 + x2) / 2 + .027, z2], '#edf5ef');
  }
  for (const rect of fixedFixtures) rectangle(context, rect, '#e2dbd2');
  rectangle(context, powderVanity.counter, finishes84b.entryStone.color, '#a49a89');
  rectangle(context, powderVanity.shelves, finishes84b.cabinetPet.color, '#ada496');
  drawShoeCabinet(context, scale);
  for (const rack of storageLayouts) {
    for (const { rect } of rack.runs) rectangle(context, rect, finishes84b.trim.color, '#aaa599');
  }
  context.save();
  context.strokeStyle = '#827c70';
  context.setLineDash([.075, .055]);
  context.beginPath();
  for (const { alongX, rect: [x1, z1, x2, z2] } of upperRails) {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    context.moveTo(alongX ? x1 : x, alongX ? z : z1);
    context.lineTo(alongX ? x2 : x, alongX ? z : z2);
  }
  context.stroke();
  context.restore();
  drawKitchen(context);
  const [bayLeft, bayBack, bayRight, bayFront] = fridgeBayRect;
  rectangle(context, fridgeBayRect, '#dce0ce');
  context.save();
  context.setLineDash([.09, .06]);
  context.strokeStyle = '#747e69';
  context.lineWidth = .026;
  context.strokeRect(bayLeft, bayBack, bayRight - bayLeft, bayFront - bayBack);
  context.restore();
  for (const bath of Object.values(bathrooms)) drawBath(context, bath);
  for (const door of doors) {
    for (const leaf of doorLeaves(door)) drawDoor(context, leaf);
  }

  for (const item of planOrder(items)) drawFurniture(context, item, item.id === selectedId, placementWarnings(item, items).length > 0, scale);
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const room of rooms) {
    const [x, z] = roomLabelPositions[room.id];
    if (items.some((item) => itemContains(item, x, z))) continue;
    const font = Math.max(8, Math.min(15, (.27 * scale))) / scale;
    context.font = `600 ${font}px system-ui, sans-serif`;
    context.lineJoin = 'round';
    context.lineWidth = 2.7 / scale;
    context.strokeStyle = room.id === roomId ? '#ebecdc' : '#f8f5eb';
    context.strokeText(room.name, x, z);
    context.fillStyle = '#3f5046';
    context.fillText(room.name, x, z);
  }
}

export function PlanCanvas({ items, selectedId, roomId, zoom, pan, setPan, zoomPlan, selectItem, selectRoom, commitMove }) {
  const canvas = useRef(null);
  const gesture = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [preview, setPreview] = useState(null);
  const [floorSamples, setFloorSamples] = useState({});
  const scale = Math.min((size.width - 30) / 11, (size.height - 52) / 15.65) * zoom;
  const frame = { ...size, scale, left: size.width / 2 - CENTER[0] * scale + pan.x, top: size.height / 2 - CENTER[1] * scale + pan.z };

  useEffect(() => {
    let active = true;
    const keys = [...new Set(rooms.map(room => roomFinishes(room).floor))];
    Promise.all(keys.map(async key => {
      const image = new Image();
      image.src = finishSampleUrl(finishes84b[key].sample);
      try { await image.decode(); return [key, image]; }
      catch { return [key, null]; }
    })).then(entries => { if (active) setFloorSamples(Object.fromEntries(entries)); });
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    const element = canvas.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    const onWheel = (event) => {
      event.preventDefault();
      zoomPlan(event.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      observer.disconnect();
      element.removeEventListener('wheel', onWheel);
    };
  }, [zoomPlan]);

  useLayoutEffect(() => {
    if (scale <= 0) return;
    draw(canvas.current, frame, preview ? patchFurniture(items, preview.id, preview) : items, selectedId, roomId, floorSamples);
  });

  function start(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left - frame.left) / scale;
    const z = (event.clientY - bounds.top - frame.top) / scale;
    const item = planOrder(items).reverse().find((candidate) => itemContains(candidate, x, z));
    gesture.current = { item, x, z, pan, left: event.clientX, top: event.clientY, moved: false };
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (item) selectItem(item.id);
  }

  function move(event) {
    const current = gesture.current;
    if (!current || !event.isPrimary) return;
    const dx = event.clientX - current.left, dz = event.clientY - current.top;
    current.moved ||= Math.hypot(dx, dz) > 3;
    if (!current.moved) return;
    if (current.item) {
      const { x, z, id } = current.item;
      const snap = event.shiftKey ? 1 : 10;
      const position = (start, delta, axis) => clamp(Math.round((start + delta * 1000 / scale) / snap) * snap, ...limits[axis]);
      current.position = { id, x: position(x, dx, 'x'), z: position(z, dz, 'z') };
      setPreview(current.position);
    } else {
      setPan({ x: current.pan.x + dx, z: current.pan.z + dz });
    }
  }

  function finish(event) {
    const current = gesture.current;
    if (!current || !event.isPrimary) return;
    if (event.type === 'pointerup') {
      if (current.position) commitMove(current.position);
      if (!current.moved && !current.item) {
        const room = rooms.find(({ boundary }) => pointInBoundary(current.x, current.z, boundary));
        if (room) selectRoom(room.id);
        else selectItem('');
      }
    }
    gesture.current = null;
    setPreview(null);
  }

  return <>
    <canvas ref={canvas} className="studio-plan" tabIndex={0} aria-label="84B 가구 배치 평면도" aria-describedby="view-help"
      onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} />
    {scale > 0 && <div className="studio-scale" aria-hidden="true"><span style={{ width: scale }} /> 1 m</div>}
  </>;
}
