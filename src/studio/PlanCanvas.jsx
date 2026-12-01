import { useLayoutEffect, useRef, useState } from 'react';
import { balconyDoor, bathServiceBoundary, bathrooms, doorLeaf, doors, facadeOpenings, interiorWalls, outline, perimeterWalls, rooms, showerScreenLayout } from '../floorPlan84b.js';
import { fixedFixtures, fridgeBayRect, itemContains, limits, placementWarnings, pointInBoundary } from './layout.js';
import { furnishingColor, productOf } from './productCatalog.js';

const CENTER = [5.2, 7.69];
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

function rectangle(context, [x1, z1, x2, z2], fill) {
  context.fillStyle = fill;
  context.fillRect(x1, z1, x2 - x1, z2 - z1);
}

function drawDoor(context, door) {
  const { x, z, width, closedAngle, openAngle } = doorLeaf(door);
  context.beginPath();
  context.moveTo(x, z);
  context.arc(x, z, width, closedAngle, openAngle, door.swing < 0);
  context.closePath();
  context.fillStyle = '#b7a58a20';
  context.fill();
  context.strokeStyle = '#9e8f79';
  context.lineWidth = .025;
  context.stroke();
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
    rectangle(context, [inset, 0, width, wetDepth], '#c9bdad');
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

function drawFurniture(context, item, active, warning, scale) {
  const w = item.width / 1000, d = item.depth / 1000;
  const x = -w / 2, z = -d / 2;
  const accent = warning ? '#a6402d' : active ? '#2d604f' : '#414d43';
  context.save();
  context.translate(item.x / 1000, item.z / 1000);
  context.rotate(item.rotation * Math.PI / 180);
  context.beginPath();
  context.roundRect(x, z, w, d, Math.min(.07, w / 4, d / 4));
  context.fillStyle = furnishingColor(item);
  context.fill();
  context.strokeStyle = accent;
  context.lineWidth = (active ? 2 : 1) / scale;
  context.stroke();
  const detail = '#fff7e88c';
  if (item.type === 'sofa') {
    rectangle(context, [x + .08 * w, z + .12 * d, -x - .08 * w, z + .30 * d], detail);
    const seats = productOf(item) ? 2 : 3;
    for (let seat = 0; seat < seats; seat++) {
      const left = x + (.11 + .79 * seat / seats) * w;
      rectangle(context, [left, z + .36 * d, left + (.79 / seats - .016) * w, -z - .09 * d], detail);
    }
  } else if (item.type === 'bed') {
    rectangle(context, [x + .09 * w, z + .09 * d, x + .47 * w, z + .28 * d], '#fff8e9');
    rectangle(context, [x + .53 * w, z + .09 * d, x + .91 * w, z + .28 * d], '#fff8e9');
    rectangle(context, [x + .06 * w, z + .33 * d, -x - .06 * w, -z - .06 * d], detail);
  } else if (item.type === 'robot') {
    rectangle(context, [x + .05 * w, z + .07 * d, -x - .05 * w, z + .48 * d], detail);
    context.beginPath();
    context.ellipse(0, d * .13, .40 * w, .35 * d, 0, 0, Math.PI * 2);
    context.fillStyle = '#615f58';
    context.fill();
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
    context.strokeRect(x - gap, z - gap, w + gap * 2, d + gap * 2);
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

function draw(canvas, { width, height, scale, left, top }, items, selectedId, roomId) {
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
    const fill = room.id === roomId ? '#ebecdc' : room.surface === 'bath' ? '#cfbeab' : room.surface ? '#e2e8e0' : '#f5e9d7';
    polygon(context, room.boundary, fill, '#b8b8a0');
  }
  polygon(context, bathServiceBoundary, '#7f8d88');
  for (const rect of [...interiorWalls, ...perimeterWalls]) rectangle(context, rect, '#516156');
  for (const [rect] of [...facadeOpenings, [balconyDoor]]) {
    rectangle(context, rect, '#88a9a7');
    const [x1, z1, x2, z2] = rect;
    rectangle(context, x2 - x1 > z2 - z1 ? [x1, (z1 + z2) / 2 - .027, x2, (z1 + z2) / 2 + .027]
      : [(x1 + x2) / 2 - .027, z1, (x1 + x2) / 2 + .027, z2], '#edf5ef');
  }
  for (const rect of fixedFixtures) rectangle(context, rect, '#a8b5a2');
  const [bayLeft, bayBack, bayRight, bayFront] = fridgeBayRect;
  rectangle(context, fridgeBayRect, '#dce0ce');
  context.save();
  context.setLineDash([.09, .06]);
  context.strokeStyle = '#747e69';
  context.lineWidth = .026;
  context.strokeRect(bayLeft, bayBack, bayRight - bayLeft, bayFront - bayBack);
  context.restore();
  for (const bath of Object.values(bathrooms)) drawBath(context, bath);
  for (const door of doors) drawDoor(context, door);

  for (const item of items) drawFurniture(context, item, item.id === selectedId, placementWarnings(item, items).length > 0, scale);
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
  const scale = Math.min((size.width - 30) / 11, (size.height - 52) / 15.65) * zoom;
  const frame = { ...size, scale, left: size.width / 2 - CENTER[0] * scale + pan.x, top: size.height / 2 - CENTER[1] * scale + pan.z };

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
    draw(canvas.current, frame, preview ? items.map((item) => item.id === preview.id ? { ...item, ...preview } : item) : items, selectedId, roomId);
  });

  function start(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left - frame.left) / scale;
    const z = (event.clientY - bounds.top - frame.top) / scale;
    const item = [...items].reverse().find((candidate) => itemContains(candidate, x, z));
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
