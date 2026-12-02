import * as THREE from 'three';
import { cushion, loft, piping } from './furnitureGeometry.js';

function lisabo(part, get, color) {
  const ash = get(color, 'wood');
  for (const side of [-1, 1]) {
    part.leg(ash, [side * .215, .002, .229], [side * .178, .426, .156], .015, .023);
    part.leg(ash, [side * .214, .002, -.235], [side * .172, .443, -.152], .015, .023);
    part.leg(ash, [side * .172, .433, -.152], [side * .169, .775, -.236], .021, .015);
    part.box(ash, side * .177, .408, .003, .028, .052, .331, .009);
  }
  part.box(ash, 0, .412, .155, .354, .044, .028, .008);
  const seat = loft([[-.012, .418, .39], [.003, .44, .403], [.009, .436, .4]], .057);
  const points = seat.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i) / .22, z = points.getZ(i) / .202;
    points.setY(i, points.getY(i) - .012 * (1 - x * x) * (1 - z * z));
  }
  seat.computeVertexNormals();
  part.put(ash, seat, 0, .441, .035);
  // 등판 양끝을 앞쪽으로 감고 윗모서리를 낮춰 성형 합판의 곡률을 만든다.
  const back = new THREE.BoxGeometry(.435, .158, .017, 24, 4, 1);
  const verts = back.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const u = verts.getX(i) / .2175, v = verts.getY(i) / .079;
    verts.setXYZ(i, verts.getX(i) * (1 + .045 * v),
      verts.getY(i) * (1 - .2 * u ** 8) - .012 * u * u,
      verts.getZ(i) + .064 * u * u - .013 * v);
  }
  back.computeVertexNormals();
  part.put(ash, back, 0, .721, -.223);
}

function bentwood(points, width, thickness) {
  const curve = new THREE.CatmullRomCurve3(points.map(([z, y]) => new THREE.Vector3(0, y, z)));
  const outer = [], inner = [];
  for (let i = 0; i <= 48; i++) {
    const p = curve.getPoint(i / 48), tangent = curve.getTangent(i / 48);
    outer.push(new THREE.Vector2(-p.z + tangent.y * thickness / 2, p.y + tangent.z * thickness / 2));
    inner.push(new THREE.Vector2(-p.z - tangent.y * thickness / 2, p.y - tangent.z * thickness / 2));
  }
  return new THREE.ExtrudeGeometry(new THREE.Shape([...outer, ...inner.reverse()]), { depth: width, bevelEnabled: false })
    .rotateY(Math.PI / 2).translate(-width / 2, 0, 0);
}

function poang(part, get, color, frame = '#d6b98c', finish = 'fabric') {
  const birch = get(frame, 'wood'), ply = get(new THREE.Color(frame).multiplyScalar(.84).getHex(), 'wood');
  const cloth = get(color, finish), cord = get(finish === 'fabric' ? '#ae9e87' : new THREE.Color(color).multiplyScalar(.78).getHex(), finish);
  const runner = [[-.355, .019], [-.17, .018], [.19, .018], [.297, .039],
    [.326, .098], [.337, .425], [.33, .533], [.295, .577], [.215, .588], [-.19, .593]];
  const seatFrame = [[.299, .382], [.18, .36], [-.13, .305], [-.191, .341],
    [-.223, .435], [-.318, .758], [-.384, .961]];
  for (const side of [-1, 1]) {
    part.put(birch, bentwood(runner, .055, .031), side * .3125, 0, 0);
    part.put(ply, bentwood(runner, .002, .004), side * .34, 0, 0);
    part.put(birch, bentwood(seatFrame, .036, .028), side * .265, 0, 0);
    part.leg(ply, [side * .265, .348, -.145], [side * .31, .58, -.174], .014, .013);
  }
  for (const [y, z] of [[.337, -.115], [.354, .155], [.878, -.348]]) part.box(birch, 0, y, z, .544, .029, .04, .006);
  part.put(cloth, cushion(.556, .09, .546), 0, .39, .063, -.14);
  part.put(cord, piping(.55, .539, .055, .0026), 0, .419, .057, -.14);
  const lean = Math.PI / 2 - .31;
  for (const [y, z, length] of [[.518, -.174, .245], [.714, -.236, .231], [.902, -.297, .202]]) {
    part.put(cloth, cushion(.555, .085, length, true), 0, y, z, lean);
    part.put(cord, piping(.555, length, length * .16, .002), 0, y, z, lean);
  }
}

// 라운지 체어 앞에 두는 가죽 발받침. 낮은 원목 다리 위에 쿠션 하나를 얹는다.
function ottoman(part, get, color, frame, finish) {
  const wood = get(frame, 'wood'), skin = get(color, finish);
  const seam = get(new THREE.Color(color).multiplyScalar(.78).getHex(), finish);
  const w = .56, d = .45;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    part.leg(wood, [sx * (w / 2 - .045), 0, sz * (d / 2 - .045)], [sx * (w / 2 - .07), .2, sz * (d / 2 - .07)], .011, .016);
  }
  part.box(wood, 0, .215, 0, w - .02, .04, d - .02, .008);
  part.put(skin, cushion(w, .19, d), 0, .235 + .19 * .5, 0);
  part.put(seam, piping(w * .984, d * .984, Math.min(w, d) * .105, .0028), 0, .235 + .19 * .86, 0);
}

export function chair(part, { get, color, model, frame, bodyFinish = 'fabric' }) {
  if (model === 'poang') poang(part, get, color, frame, bodyFinish);
  else if (model === 'ottoman') ottoman(part, get, color, frame, bodyFinish);
  else lisabo(part, get, color);
}
