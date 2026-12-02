import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { INDUCTION_OPTION } from '../shared/project.js';
import lighting84b from './interiorLighting84b.json' with { type: 'json' };
import { dishwasherBay, kitchenWallCabinets, kitchenWorktop, kitchenWorktopOutline } from './floorPlan84b.js';

const counterTop = .91, slabBottom = .881, plinthHeight = .095;

// 상판 타공과 싱크볼 단면이 같은 곡선을 사용하도록 X, -Z 평면에서 둥근 사각형을 만듭니다.
function basinRim([left, back, right, front], inset, radius) {
  const corners = [[right - inset - radius, -front + inset + radius], [right - inset - radius, -back - inset - radius],
    [left + inset + radius, -back - inset - radius], [left + inset + radius, -front + inset + radius]];
  const points = [];
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k <= 8; k++) {
      const a = (i - 1 + k / 8) * Math.PI / 2;
      points.push(new THREE.Vector2(corners[i][0] + radius * Math.cos(a), corners[i][1] + radius * Math.sin(a)));
    }
  }
  return points;
}

function sinkGeometry(sink, drainX, drainZ) {
  const vertices = [], indices = [];
  const sections = [[0, .911, .040], [.003, .914, .039], [.010, .914, .036], [.016, .906, .033],
    [.019, .891, .032], [.027, .755, .037], [.043, .726, .045], [.065, .718, .051]];
  let count = 0;
  for (const [inset, y, r] of sections) {
    const points = basinRim(sink, inset, r);
    count = points.length;
    for (const p of points) vertices.push(p.x, y, -p.y);
  }
  const center = vertices.length / 3;
  vertices.push(drainX, .702, drainZ);
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < sections.length; j++) {
      const a = j * count + i, b = j * count + (i + 1) % count;
      if (j === sections.length - 1) indices.push(a, b, center);
      else indices.push(a, b, a + count, b, b + count, a + count);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function makeKitchen(boxGeometry, finishes) {
  const group = new THREE.Group(), uppers = new THREE.Group();
  group.name = '주방 조리대';
  uppers.name = '천장에 맞닿는 상부장';
  group.add(uppers);
  const geometries = new Set();
  const steel = new THREE.MeshStandardMaterial({ color: 0xcdd0d0, roughness: .27, metalness: .82 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf0f1ef, roughness: .13, metalness: .94 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x292928, roughness: .55, metalness: .48 });
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0x232322, roughness: .22, metalness: .36, clearcoat: .42 });
  const ovenGlass = new THREE.MeshPhysicalMaterial({ color: 0x292b2b, roughness: .10, metalness: .53, clearcoat: .75 });
  const reveal = new THREE.MeshStandardMaterial({ color: 0x8c8177, roughness: .64 });
  const diffuser = new THREE.MeshBasicMaterial({ color: lighting84b.colors.diffuser, toneMapped: false });
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 28);
  const [sinkRun, hobRun, extension] = kitchenWorktop.sections;
  const { sink, cooktop } = kitchenWorktop;
  const { cabinetPet, upperCabinet, worktop } = finishes;
  const [cx1, cz1, cx2, cz2] = cooktop.rect;
  const hobX = (cx1 + cx2) / 2;

  function mesh(geometry, surface, parent = group) {
    const part = new THREE.Mesh(geometry, surface);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    if (geometry !== boxGeometry) geometries.add(geometry);
    return part;
  }

  function box(rect, bottom, top, surface, parent = group, bevel = 0) {
    const [x1, z1, x2, z2] = rect;
    const w = x2 - x1, h = top - bottom, d = z2 - z1;
    const x = (x1 + x2) / 2, y = (bottom + top) / 2, z = (z1 + z2) / 2;
    let geometry = boxGeometry;
    if (bevel) geometry = new RoundedBoxGeometry(w, h, d, 2, bevel);
    else if (surface === upperCabinet) geometry = new THREE.BoxGeometry(w, h, d);
    if (surface === upperCabinet) {
      const { position, normal, uv } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const horizontal = Math.abs(normal.getY(i)) > .75;
        const side = Math.abs(normal.getX(i)) > .75;
        uv.setXY(i, side ? z + position.getZ(i) : x + position.getX(i),
          horizontal ? z + position.getZ(i) : y + position.getY(i));
      }
    }
    const part = mesh(geometry, surface, parent);
    part.position.set(x, y, z);
    if (geometry === boxGeometry) part.scale.set(w, h, d);
    return part;
  }

  function rod(from, to, radius, surface, parent = group) {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const axis = end.clone().sub(start);
    const part = mesh(cylinder, surface, parent);
    part.position.addVectors(start, end).multiplyScalar(.5);
    part.scale.set(radius, axis.length(), radius);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    return part;
  }

  const eastFront = sinkRun[0], southFront = hobRun[1];
  const [, bayStart, , bayEnd] = dishwasherBay.opening;
  function besideDishwasher([left, back, right, front], ...args) {
    if (back < bayStart) box([left, back, right, Math.min(front, bayStart)], ...args);
    if (front > bayEnd) box([left, Math.max(back, bayEnd), right, front], ...args);
  }
  // 걸레받이와 문짝을 상판보다 안에 두고, 싱크볼이 들어갈 깊이를 비워 둡니다.
  for (const section of kitchenWorktop.sections) {
    const [left, back, right, front] = section;
    const base = section === sinkRun ? besideDishwasher : box;
    base([left + .06, back + .045, right, front - .028], .009, plinthHeight, reveal);
    base([left + .018, back + .018, right - .002, front - .012], plinthHeight, .675, cabinetPet);
  }
  besideDishwasher([eastFront + .038, sinkRun[1], eastFront + .056, southFront], plinthHeight, slabBottom, reveal);
  for (const z of [bayStart - .014, bayEnd]) {
    box([eastFront + .03, z, sinkRun[2] - .003, z + .014], plinthHeight, slabBottom, cabinetPet);
  }
  box([eastFront + .064, bayStart, eastFront + .074, bayEnd], .009, plinthHeight, reveal);
  box([eastFront + .038, bayStart, eastFront + .056, bayEnd], dishwasherBay.openingTop, slabBottom, reveal);
  box([dishwasherBay.frontX, bayStart + .002, eastFront + .030, bayEnd - .002],
    dishwasherBay.openingTop, slabBottom - .025, cabinetPet, group, .002);
  box([extension[0] + .016, southFront + .038, eastFront + .04, southFront + .056], plinthHeight, slabBottom, reveal);
  box([extension[0] + .005, southFront + .011, extension[0] + .023, extension[3] - .008], plinthHeight, slabBottom, cabinetPet);
  box([extension[0] + .023, extension[3] - .024, extension[2], extension[3] - .006], plinthHeight, slabBottom, cabinetPet);
  const baseDoors = [sinkRun[1] + .004, bayEnd, (sink[1] + sink[3]) / 2, sink[3] + .06, southFront];
  for (let i = 0; i < baseDoors.length - 1; i++) {
    besideDishwasher([eastFront + .009, baseDoors[i] + .002, eastFront + .030, baseDoors[i + 1] - .002],
      plinthHeight + .004, slabBottom - .025, cabinetPet, group, .002);
  }
  const ovenLeft = hobX - .298, ovenRight = hobX + .298;
  for (const [left, right] of [[extension[0] + .025, ovenLeft], [ovenRight, eastFront + .008]]) {
    for (const [lo, hi] of [[plinthHeight + .004, .455], [.460, slabBottom - .025]]) {
      box([left + .002, southFront + .009, right - .002, southFront + .030], lo, hi, cabinetPet, group, .002);
    }
  }
  box([ovenLeft, southFront + .012, ovenRight, southFront + .034], plinthHeight + .004, .234, cabinetPet, group, .002);
  box([ovenLeft, southFront + .008, ovenRight, southFront + .037], .238, slabBottom - .012, iron, group, .003);
  box([ovenLeft + .013, southFront + .003, ovenRight - .013, southFront + .008], .259, .682, ovenGlass, group, .002);
  box([ovenLeft + .011, southFront + .003, ovenRight - .011, southFront + .010], .709, .839, steel, group, .002);
  box([hobX - .069, southFront + .001, hobX + .069, southFront + .004], .748, .796, enamel);
  for (const x of [ovenLeft + .079, ovenRight - .079]) {
    rod([x, .773, southFront + .005], [x, .773, southFront - .009], .019, iron);
    rod([x, .667, southFront + .006], [x, .667, southFront - .028], .009, steel);
  }
  rod([ovenLeft + .06, .667, southFront - .028], [ovenRight - .06, .667, southFront - .028], .010, steel);

  const shape = new THREE.Shape(kitchenWorktopOutline.map(([x, z]) => new THREE.Vector2(x, -z)));
  shape.holes.push(new THREE.Path(basinRim(sink, .009, .036)));
  const topGeometry = new THREE.ExtrudeGeometry(shape, { depth: counterTop - slabBottom, bevelEnabled: false });
  topGeometry.rotateX(-Math.PI / 2);
  mesh(topGeometry, worktop).position.y = slabBottom;
  const drainX = (sink[0] + sink[2]) / 2, drainZ = sink[3] - .21;
  mesh(sinkGeometry(sink, drainX, drainZ), steel);
  rod([drainX, .702, drainZ], [drainX, .708, drainZ], .052, chrome);
  rod([drainX, .708, drainZ], [drainX, .709, drainZ], .040, iron);
  const strainer = new THREE.Shape();
  strainer.absarc(0, 0, .036, 0, Math.PI * 2, false);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, hole = new THREE.Path();
    hole.absarc(.024 * Math.cos(a), .024 * Math.sin(a), .003, 0, Math.PI * 2, true);
    strainer.holes.push(hole);
  }
  mesh(new THREE.ShapeGeometry(strainer, 8).rotateX(-Math.PI / 2), steel).position.set(drainX, .710, drainZ);

  // 도면에서 수전은 창 쪽 테두리의 배수구 가까이에 설치됩니다.
  const tapX = sink[2] + .057, tapZ = sink[3] - .113;
  rod([tapX, counterTop, tapZ], [tapX, .919, tapZ], .030, chrome);
  rod([tapX, .919, tapZ], [tapX, 1.046, tapZ], .023, chrome);
  const faucet = new THREE.CurvePath();
  const p = (reach, y) => new THREE.Vector3(tapX - reach * .69, y, tapZ - reach * .724);
  faucet.add(new THREE.LineCurve3(p(0, 1.04), p(0, 1.175)));
  faucet.add(new THREE.CubicBezierCurve3(p(0, 1.175), p(0, 1.323), p(.222, 1.327), p(.228, 1.176)));
  faucet.add(new THREE.LineCurve3(p(.228, 1.176), p(.234, 1.132)));
  mesh(new THREE.TubeGeometry(faucet, 52, .011, 16, false), chrome);
  rod(p(.228, 1.172).toArray(), p(.236, 1.127).toArray(), .014, steel);
  rod([tapX, .994, tapZ], [tapX, .994, tapZ + .041], .014, chrome);
  rod([tapX, .994, tapZ + .041], [tapX - .009, 1.066, tapZ + .041], .005, chrome);

  const induction = new THREE.Group();
  induction.name = INDUCTION_OPTION.title;
  group.add(induction);
  const glass = new THREE.MeshPhysicalMaterial({ color: cooktop.glassColor, roughness: .19, clearcoat: .8, clearcoatRoughness: .13 });
  const ink = new THREE.MeshStandardMaterial({ color: cooktop.markingColor, roughness: .43 });
  const glassTop = counterTop + .006;
  box(cooktop.rect, counterTop, glassTop, glass, induction, .002);
  function marking(geometry, x, z) {
    const part = mesh(geometry.rotateX(-Math.PI / 2), ink, induction);
    part.position.set(x, glassTop + .0002, z);
    part.castShadow = false;
  }
  for (const [u, v, radius] of cooktop.zones) {
    marking(new THREE.RingGeometry(radius - .0018, radius, 80), cx1 + u * (cx2 - cx1), cz1 + v * (cz2 - cz1));
  }
  // 앞쪽의 전원과 화력 조절 기호도 유리 표면에 인쇄합니다.
  const controlZ = cz1 + .041, powerX = hobX - .088;
  marking(new THREE.RingGeometry(.0066, .008, 32, 1, -Math.PI * .30, Math.PI * 1.60), powerX, controlZ);
  marking(new THREE.PlaneGeometry(.0015, .008), powerX, controlZ + .006);
  for (const dx of [-.041, .041]) marking(new THREE.PlaneGeometry(.014, .0018), hobX + dx, controlZ);
  marking(new THREE.PlaneGeometry(.0018, .014), hobX - .041, controlZ);

  const { bottom, top, runs } = kitchenWallCabinets;
  const cornerX = runs[1].rect[0];
  if (!THREE.UniformsLib.LTC_HALF_1) RectAreaLightUniformsLib.init();
  function taskLight(rect, alongX) {
    const [x1, z1, x2, z2] = rect;
    box(rect, bottom - .008, bottom, steel, uppers);
    box([x1 + .002, z1 + .002, x2 - .002, z2 - .002], bottom - .010, bottom - .008, diffuser, uppers);
    const light = new THREE.RectAreaLight(lighting84b.colors.task, 16, alongX ? x2 - x1 : z2 - z1, alongX ? z2 - z1 : x2 - x1);
    light.position.set((x1 + x2) / 2, bottom - .011, (z1 + z2) / 2);
    light.up.set(alongX ? 0 : 1, 0, alongX ? 1 : 0);
    light.lookAt(light.position.x + (alongX ? 0 : .20), bottom - 1, light.position.z + (alongX ? .20 : 0));
    uppers.add(light);
  }

  for (const { rect, face } of runs) {
    const [x1, z1, x2, z2] = rect;
    const west = face === 'west';
    box([x1 + (west ? .020 : 0), z1 + (west ? 0 : .020), x2, z2], bottom, top, upperCabinet, uppers);
    if (!west) box([cornerX, z1, x2, z1 + .020], bottom, top, upperCabinet, uppers);
    const limits = west ? [z1, z2] : [x1, hobX, 2 * hobX - x1, cornerX];
    for (let i = 1; i < limits.length; i++) {
      const a = limits[i - 1] + .0015, b = limits[i] - .0015;
      const door = west ? [x1, a, x1 + .021, b] : [a, z1, b, z1 + .021];
      box(door, bottom + .002, top, upperCabinet, uppers, .0015);
    }
    if (west) taskLight([x2 - .143, z1 + .023, x2 - .113, z2 - .023], false);
    else {
      for (const [a, b] of [[x1 + .022, hobX - .305], [hobX + .305, cornerX - .022]]) {
        taskLight([a, z2 - .143, b, z2 - .113], true);
      }
    }
  }
  const hoodZ = runs[2].rect[1];
  box([hobX - .298, hoodZ - .047, hobX + .298, hoodZ + .272], bottom - .039, bottom, steel, uppers, .004);
  for (const x of [hobX - .139, hobX + .139]) {
    box([x - .129, hoodZ + .012, x + .129, hoodZ + .212], bottom - .041, bottom - .039, iron, uppers);
    for (let row = 0; row < 9; row++) {
      const z = hoodZ + .024 + row * .021;
      box([x - .121, z, x + .121, z + .009], bottom - .042, bottom - .04, steel, uppers);
    }
  }
  for (const dx of [-.235, .235]) rod([hobX + dx, bottom - .041, hoodZ - .018],
    [hobX + dx, bottom - .039, hoodZ - .018], .012, diffuser, uppers);

  return { group, uppers, dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const material of [steel, chrome, iron, enamel, ovenGlass, reveal, diffuser, glass, ink]) material.dispose();
  } };
}
