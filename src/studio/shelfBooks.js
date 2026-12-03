import * as THREE from 'three';
import { jacketUV, shelfEditions, spineLeft, spineRight } from './bookJackets.js';

const paperStocks = ['#efe7d4', '#e7d9be', '#f0ecdf', '#e9e0cd', '#e3d7c1'];

// Trace the continuous binding from the rear board, around the rounded spine, to the front board.
function binding(width, height, depth, gauge, crown, edition, hardback) {
  const half = width / 2, head = height / 2, fore = -depth / 2, shoulder = depth / 2 - crown;
  const groove = hardback ? .00068 : .00023;
  const board = [[fore, 0], [shoulder - .011, 0], [shoulder - .0078, groove],
    [shoulder - .0064, groove], [shoulder - .0034, 0]];
  const path = board.map(([z, inset]) => [-half + inset, z, spineLeft * (z - fore) / (shoulder - fore)]);
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * (i / 10 - .5), across = Math.sin(angle);
    path.push([half * across, shoulder + crown * Math.cos(angle), spineLeft + (spineRight - spineLeft) * (1 + across) / 2]);
  }
  for (const [z, inset] of [...board].reverse()) {
    path.push([half - inset, z, spineRight + (1 - spineRight) * (shoulder - z) / (shoulder - fore)]);
  }

  const bevel = Math.min(.00048, gauge * .31);
  // For each section store the inset, height and normal in the plane of the board edge.
  const rim = [[bevel, -head, .55, -.835], [0, -head + bevel, 1, 0], [0, head - bevel, 1, 0],
    [bevel, head, .55, .835], [gauge, head, -.70, .714], [gauge, -head, -.70, -.714]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < path.length; i++) {
    const [x, z, u] = path[i];
    const previous = path[Math.max(0, i - 1)], next = path[Math.min(path.length - 1, i + 1)];
    const before = new THREE.Vector2(x - previous[0], z - previous[1]).normalize();
    const tangent = new THREE.Vector2(next[0] - x, next[1] - z).normalize().add(before).normalize();
    const nx = -tangent.y, nz = tangent.x;
    for (const [inset, y, outward, vertical] of rim) {
      positions.push(x - inset * nx, y, z - inset * nz);
      normals.push(outward * nx, vertical, outward * nz);
      uvs.push(...jacketUV(edition, u, (y + head) / height));
    }
    if (i === 0) continue;
    const a = (i - 1) * rim.length, b = i * rim.length;
    for (let j = 0; j < rim.length; j++) {
      const k = (j + 1) % rim.length;
      indices.push(a + j, b + j, a + k, b + j, b + k, a + k);
    }
  }
  // Close both board tips where the page block is recessed.
  for (const end of [0, path.length - 1]) {
    const cap = positions.length / 3, start = end * rim.length;
    for (let j = 0; j < rim.length; j++) {
      const p = 3 * (start + j);
      positions.push(positions[p], positions[p + 1], positions[p + 2]);
      normals.push(0, 0, -1);
      uvs.push(...jacketUV(edition, path[end][2], .025));
    }
    for (let j = 1; j < rim.length - 1; j++) {
      if (end === 0) indices.push(cap, cap + j, cap + j + 1);
      else indices.push(cap, cap + j + 1, cap + j);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function paperBlock(width, height, fore, shoulder, edition, hardback) {
  const geometry = new THREE.BoxGeometry(width, height, shoulder - fore, 12, 1, 1);
  const { position, normal, uv } = geometry.attributes, colors = [];
  const tone = new THREE.Color(paperStocks[edition % paperStocks.length]);
  const hollow = hardback ? .00135 : .00033;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const across = 2 * x / width, atFore = z < 0;
    position.setZ(i, z + (fore + shoulder) / 2 + (atFore ? hollow * (1 - across ** 2) : 0));
    if (normal.getZ(i) < -.99) {
      const slope = -4 * hollow * across / width, length = Math.hypot(slope, 1);
      normal.setXYZ(i, slope / length, 0, -1 / length);
    }
    const along = normal.getY(i) ? z / (shoulder - fore) : y / height;
    // Sheets are stacked along X. Their grain turns with a book laid flat.
    uv.setXY(i, .026 + (edition % 5) * .061 + (x + width / 2) / .073, .44 + .78 * along);
    colors.push(tone.r, tone.g, tone.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function headband(width, radius) {
  const geometry = new THREE.CylinderGeometry(radius, radius, width, 6, 1);
  const { position, uv } = geometry.attributes, colors = [];
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .08 + (position.getY(i) + width / 2) / .073, .9625);
    colors.push(1, 1, 1);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry.rotateZ(Math.PI / 2);
}

export function boundBook(part, get, book, lean = 0) {
  const { x, bottom, thickness, height, front, edition, stacked, yaw = 0 } = book;
  const paperback = edition >= 10 && edition < 20;
  const depth = Math.min(book.depth, height * (.69 + (edition % 5) * .037));
  const gauge = paperback ? .00074 : Math.min(.0022, thickness * .066);
  const lip = paperback ? .00065 : .00225;
  const crown = paperback ? .00095 : Math.min(.0044, thickness * .13);
  const paperWidth = thickness - 2 * (gauge + (paperback ? .00026 : .00075));
  const shoulder = depth / 2 - crown, paperHeight = height - 2 * lip;
  const angle = stacked ? Math.PI / 2 : lean, c = Math.cos(angle), s = Math.abs(Math.sin(angle));
  const cx = stacked ? x : x + Math.sign(lean) * (thickness * c + height * s - thickness) / 2;
  const cy = bottom + (height * c + thickness * s) / 2;
  function place(geometry, material) {
    part.put(material, geometry.rotateZ(angle), cx, cy, front - depth / 2, 0, yaw);
  }
  const cover = get('#ffffff', edition < 10 || edition >= 30 ? 'bookCloth' : 'printedJacket');
  const paper = get('#ffffff', 'bookPaper');
  place(binding(thickness, height, depth, gauge, crown, edition, !paperback), cover);
  place(paperBlock(paperWidth, paperHeight, -depth / 2 + lip, shoulder - .00045, edition, !paperback), paper);
  if (!paperback) {
    for (const end of [-1, 1]) {
      place(headband(paperWidth, .00076).translate(0, end * paperHeight / 2, shoulder + .00020), paper);
    }
  }
}

function supportedLean(books, index, left, right) {
  const book = books[index], prev = books[index - 1], next = books[index + 1];
  const start = book.x - book.thickness / 2, end = book.x + book.thickness / 2;
  const leftGap = start - (prev ? prev.x + (prev.stacked ? prev.height : prev.thickness) / 2 : left);
  const rightGap = (next ? next.x - (next.stacked ? next.height : next.thickness) / 2 : right) - end;
  // The upper corner rests against a taller neighbour. Only the foot moves into the free space.
  if (leftGap > .018 && rightGap < .002 && next && !next.stacked && next.height >= book.height) {
    return -Math.min(.13, leftGap * .46 / book.height);
  }
  if (rightGap > .018 && leftGap < .002 && prev && !prev.stacked && prev.height >= book.height) {
    return Math.min(.13, rightGap * .46 / book.height);
  }
  return 0;
}

function fillBay(part, get, nextEdition, { left, right, bottom, height, back, depth, seed }) {
  let state = seed;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const books = [];
  let x = left + .006;
  // Keep the seeded arrangement and its random draw order for previously saved shelves.
  while (x < right - .03) {
    if (random() < .08) { x += .04 + random() * .05; continue; }
    if (random() < .1) {
      const span = .2 + random() * .05;
      if (x + span > right) break;
      let y = bottom;
      for (let i = 0, count = 3 + Math.floor(random() * 3); i < count; i++) {
        const thick = .018 + random() * .02, deep = depth * (.72 + random() * .2);
        const edition = nextEdition(Math.floor(random() * 10), true);
        books.push({ x: x + span / 2, bottom: y, thickness: thick, height: span - random() * .03,
          depth: deep, front: back + deep, edition, stacked: true });
        y += thick;
      }
      x += span + .01;
    } else {
      const thick = .018 + random() * .03, tall = height * (.62 + random() * .3), deep = depth * (.7 + random() * .25);
      if (x + thick > right) break;
      const edition = nextEdition(Math.floor(random() * 10), false);
      books.push({ x: x + thick / 2, bottom, thickness: thick - .001, height: tall, depth: deep, front: back + deep, edition });
      x += thick;
    }
  }
  books.forEach((book, i) => boundBook(part, get, book, book.stacked ? 0 : supportedLean(books, i, left, right)));
}

export function shelfBooks(part, get) {
  const nextEdition = shelfEditions();
  return bay => fillBay(part, get, nextEdition, bay);
}
