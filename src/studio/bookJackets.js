import * as THREE from 'three';

const columns = 8, rows = 5, cellWidth = 294, cellHeight = 384, gutter = 4;
export const spineLeft = .25, spineRight = .45;
const colors = ['#7b3b2c', '#2f4a3f', '#c9b48f', '#3d4a5c', '#e6dcc8', '#8a6a3f', '#4f3a33', '#a2856a', '#1f2a2c', '#b9603f'];
const accents = ['#ddba92', '#bad0b3', '#75594c', '#b9cbd7', '#646d72', '#e6ce9e', '#d6a792', '#654e43', '#c2c7ad', '#edd0a7'];
const titles = [
  ['정원의 시간', 'Garden Hours'], ['나무의 결', 'Wood and Grain'], ['방의 표정', 'Rooms in Light'],
  ['푸른 저녁', 'The Blue Hour'], ['종이와 연필', 'Paper and Pencil'], ['흙의 온도', 'Earth and Ochre'],
  ['오래된 의자', 'The Quiet Chair'], ['사물의 자리', 'A Place for Objects'], ['밤의 연주', 'Nocturnes'], ['붉은 언덕', 'Red Hills'],
  ['골목을 걷다', 'Side Streets'], ['잎의 뒷면', 'Leaf Studies'], ['바람의 기록', 'Wind Journal'],
  ['낮은 창', 'Windows'], ['작은 서점', 'Book Rooms'], ['여름 산책', 'Summer Walks'],
  ['긴 오후', 'Late Afternoon'], ['모래의 빛', 'Sand and Light'], ['듣는 방', 'Listening Rooms'], ['계절 편지', 'Seasonal Letters'],
  ['토기의 선', 'Clay Forms'], ['숲의 윤곽', 'Forest Atlas'], ['바닷가에서', 'At the Shore'],
  ['도시의 단면', 'City Sections'], ['여백의 집', 'Open Space'], ['오래된 지도', 'Landforms'],
  ['흑백의 오후', 'Silver Prints'], ['천의 질감', 'Woven Surface'], ['음과 간격', 'Intervals'], ['석양 노트', 'Evening Notes'],
  ['오후의 찻잔', 'Afternoon Tea'], ['숲의 소리', 'Woodland Sounds'], ['창가의 노트', 'Window Notes'],
  ['밤의 항구', 'Harbour Lights'], ['연필 풍경', 'In Graphite'], ['작은 작업실', 'The Workshop'],
  ['산의 그늘', 'Mountain Shade'], ['바람의 무늬', 'Wind Patterns'], ['느린 악장', 'Slow Movements'], ['골목의 빛', 'Borrowed Light'],
];
const serif = 'Georgia, Batang, "Noto Serif KR", serif';
const sans = '"Malgun Gothic", "Apple SD Gothic Neo", Arial, sans-serif';

export function shelfEditions() {
  const issued = new Uint8Array(colors.length);
  return (color, stacked) => {
    const series = (issued[color]++ + color) % 4;
    return color + colors.length * (stacked && series === 0 ? 3 : series);
  };
}

export function jacketUV(edition, u, v) {
  const x = (edition % columns) * cellWidth + gutter + .5 + u * (cellWidth - 2 * gutter - 1);
  const y = Math.floor(edition / columns) * cellHeight + gutter + .5 + (1 - v) * (cellHeight - 2 * gutter - 1);
  return [x / (columns * cellWidth), 1 - y / (rows * cellHeight)];
}

function lettering(ctx, label, x, y, font, color, align = 'left', width) {
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  if (width) ctx.fillText(label, x, y, width);
  else ctx.fillText(label, x, y);
}

function printSpine(ctx, { title, english, ink, accent, base, style, number }) {
  const odd = Number(number) % 2;
  if (style === 0) {
    ctx.fillStyle = accent;
    for (const y of [12, 15, 216]) ctx.fillRect(5, y, 22, .8);
    let y = odd ? 39 : 52;
    for (const glyph of title) {
      if (glyph !== ' ') lettering(ctx, glyph, 16, y, 'bold 15px ' + serif, ink, 'center');
      y += glyph === ' ' ? 6 : 19;
    }
    lettering(ctx, number, 16, 204, 'italic 10px ' + serif, accent, 'center');
  } else if (style === 3) {
    ctx.fillStyle = '#e7dfcc'; ctx.fillRect(3, 39, 26, 119);
    ctx.strokeStyle = accent; ctx.lineWidth = .7; ctx.strokeRect(4.5, 40.5, 23, 116);
    ctx.save(); ctx.translate(16, 48); ctx.rotate(Math.PI / 2);
    lettering(ctx, title, 0, 0, 'bold 14px ' + serif, '#333b37', 'left', 103); ctx.restore();
    lettering(ctx, number, 16, 199, 'italic 9px ' + serif, ink, 'center');
  } else {
    if (style === 1) {
      ctx.fillStyle = '#e4decd'; ctx.fillRect(0, 0, 32, 27);
      lettering(ctx, number, 16, 14, 'bold 11px ' + serif, '#3f443b', 'center');
    } else {
      ctx.fillStyle = accent; ctx.fillRect(0, 194, 32, 26);
      lettering(ctx, number, 16, 207, 'bold 12px ' + sans, base, 'center');
    }
    ctx.save();
    ctx.translate(16, style === 1 ? 36 : (odd ? 23 : 13)); ctx.rotate(Math.PI / 2);
    const label = style === 1 ? title : english;
    const font = style === 1 ? (odd ? 'bold 14px ' : '15px ') + sans : (odd ? 'bold 15px ' : 'italic 16px ') + serif;
    lettering(ctx, label, 0, 0, font, ink, 'left', 162);
    ctx.restore();
  }
  lettering(ctx, ['FOLIO', '산책', 'form', '소요'][style], 16, 232, (style === 2 ? 'italic 8px ' + serif : '7px ' + sans), ink, 'center');
}

function linePrint(ctx, number, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = .85;
  const phase = Number(number) * .43;
  for (let line = 0; line < 14; line++) {
    ctx.beginPath();
    for (let x = 0; x <= 140; x += 4) {
      const y = line * 3.6 + 12 * Math.sin(x * .037 + phase + line * .065) + 4 * Math.cos(.083 * x - phase);
      if (!x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function printCover(ctx, { title, english, ink, accent, base, style, number }) {
  if (style === 0) {
    ctx.strokeStyle = accent; ctx.lineWidth = .75; ctx.strokeRect(10, 11, 140, 226);
    lettering(ctx, 'F O L I O', 80, 31, '9px ' + sans, accent, 'center');
    lettering(ctx, title, 80, 73, 'bold 21px ' + serif, ink, 'center', 124);
    lettering(ctx, english, 80, 94, 'italic 11px ' + serif, accent, 'center', 124);
    ctx.save(); ctx.translate(27, 139); ctx.scale(.75, .76); linePrint(ctx, number, accent); ctx.restore();
    lettering(ctx, number, 80, 214, 'italic 12px ' + serif, ink, 'center');
  } else if (style === 1) {
    ctx.fillStyle = '#e4decd'; ctx.fillRect(0, 0, 160, 27);
    lettering(ctx, '산책 문고', 13, 14, 'bold 9px ' + sans, '#42483e');
    lettering(ctx, number, 147, 14, '12px ' + serif, '#42483e', 'right');
    lettering(ctx, title, 12, 66, 'bold 24px ' + serif, ink, 'left', 135);
    lettering(ctx, english, 13, 89, 'italic 12px ' + serif, ink, 'left', 133);
    ctx.save(); ctx.translate(10, 147); linePrint(ctx, number, accent); ctx.restore();
  } else if (style === 2) {
    lettering(ctx, english, 13, 27, 'bold 21px ' + serif, ink, 'left', 134);
    lettering(ctx, title, 14, 50, '11px ' + sans, ink);
    ctx.save(); ctx.beginPath(); ctx.rect(13, 71, 134, 107); ctx.clip();
    ctx.fillStyle = accent; ctx.fillRect(13, 71, 134, 107);
    ctx.fillStyle = base;
    if (Number(number) % 2) {
      ctx.beginPath(); ctx.arc(60 + Number(number) % 37, 116, 31, 0, 2 * Math.PI); ctx.fill();
    } else {
      for (let i = 0; i < 4; i++) ctx.fillRect(31 + 24 * i, 85 + 12 * (i % 3), 13, 91);
    }
    ctx.translate(10, 132); linePrint(ctx, number, ink); ctx.restore();
    ctx.fillStyle = accent; ctx.fillRect(0, 194, 160, 26);
    lettering(ctx, 'FORM STUDIES', 14, 208, 'bold 10px ' + sans, base);
    lettering(ctx, number, 146, 208, 'bold 13px ' + serif, base, 'right');
  } else {
    ctx.fillStyle = '#e7dfcc'; ctx.fillRect(19, 22, 122, 134);
    ctx.strokeStyle = accent; ctx.lineWidth = .8; ctx.strokeRect(22, 25, 116, 128);
    lettering(ctx, title, 80, 52, '19px ' + serif, '#333b37', 'center', 105);
    lettering(ctx, english, 80, 73, 'italic 10px ' + serif, '#55584e', 'center', 106);
    ctx.save(); ctx.translate(42, 102); ctx.scale(.54, .64); linePrint(ctx, number, base); ctx.restore();
    lettering(ctx, '소요 선집', 80, 218, '9px ' + sans, ink, 'center');
  }
}

function printBack(ctx, { english, ink, accent, style, number }) {
  if (style === 1) { ctx.fillStyle = '#e4decd'; ctx.fillRect(0, 0, 160, 27); }
  lettering(ctx, english, 17, 68, 'italic 14px ' + serif, ink, 'left', 125);
  ctx.fillStyle = accent; ctx.fillRect(17, 86, 31, 1);
  lettering(ctx, 'FIELD EDITIONS', 17, 99, '8px ' + sans, ink);
  lettering(ctx, 'FOLIO  ' + number, 17, 217, '9px ' + serif, ink);
  ctx.fillStyle = '#e6e1d3'; ctx.fillRect(93, 201, 51, 27);
  ctx.fillStyle = '#383a35';
  for (let x = 97; x < 139;) {
    const width = (x * Number(number)) % 3 + 1;
    ctx.fillRect(x, 205, width, 17);
    x += width + 1 + x % 2;
  }
}

function surfaceGrain(ctx) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const paper = tile.getContext('2d'), pixels = paper.createImageData(64, 64);
  let seed = 1439;
  for (let i = 0; i < 4096; i++) {
    seed = Math.imul(seed, 16807) >>> 0;
    const tone = seed >>> 24;
    pixels.data.set([tone, tone, tone, 255], 4 * i);
  }
  paper.putImageData(pixels, 0, 0);
  return ctx.createPattern(tile, 'repeat');
}

export function bookJacketAtlas() {
  let map;
  if (typeof document === 'undefined') {
    // Headless model construction still has the correct jacket colors.
    const pixels = new Uint8Array(columns * rows * 4);
    for (let i = 0; i < titles.length; i++) {
      const rgb = parseInt(colors[i % 10].slice(1), 16);
      pixels.set([rgb >> 16, rgb >> 8 & 255, rgb & 255, 255], 4 * ((rows - 1 - Math.floor(i / columns)) * columns + i % columns));
    }
    map = new THREE.DataTexture(pixels, columns, rows);
  } else {
    const canvas = document.createElement('canvas');
    canvas.width = columns * cellWidth; canvas.height = rows * cellHeight;
    const ctx = canvas.getContext('2d'), grain = surfaceGrain(ctx);
    titles.forEach(([title, english], i) => {
      const base = colors[i % 10], light = [2, 4, 7].includes(i % 10);
      const design = { title, english, base, ink: light ? '#303c35' : '#f3e8d0', accent: accents[i % 10],
        style: Math.floor(i / 10), number: String(i + 1).padStart(2, '0') };
      const x = i % columns * cellWidth, y = Math.floor(i / columns) * cellHeight;
      ctx.fillStyle = base; ctx.fillRect(x, y, cellWidth, cellHeight);
      const w = cellWidth - 2 * gutter, h = cellHeight - 2 * gutter;
      for (const [from, to, width, paint] of [[0, spineLeft, 160, printBack], [spineLeft, spineRight, 32, printSpine], [spineRight, 1, 160, printCover]]) {
        ctx.save(); ctx.translate(x + gutter + from * w, y + gutter); ctx.scale(w * (to - from) / width, h / 248);
        ctx.beginPath(); ctx.rect(0, 0, width, 248); ctx.clip(); paint(ctx, design); ctx.restore();
      }
      ctx.fillStyle = grain; ctx.globalAlpha = design.style === 0 ? .040 : .022;
      ctx.fillRect(x, y, cellWidth, cellHeight); ctx.globalAlpha = 1;
    });
    map = new THREE.CanvasTexture(canvas);
    map.anisotropy = 8;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  map.name = 'Book_jackets'; map.needsUpdate = true;
  return map;
}
