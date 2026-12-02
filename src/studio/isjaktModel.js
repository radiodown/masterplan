import * as THREE from 'three';
import { loft, turnedProfile } from './furnitureGeometry.js';
import { products } from './productCatalog.js';

const product = products['904.597.15'];
const [width, , height] = product.size;
const { upper, reading } = product.heads;
const pitch = THREE.MathUtils.degToRad(reading.tilt);

function knurledKnob() {
  const profile = [[0, 0], [.0088, 0], [.0094, .001], [.0094, .008], [.0087, .009], [0, .009]];
  const segments = 96, geometry = turnedProfile(profile, segments);
  const vertices = geometry.attributes.position;
  // 교대로 홈을 내서 원통 옆면에만 세로 널링을 만든다.
  for (let segment = 1; segment < segments; segment += 2) {
    for (const row of [2, 3]) {
      const i = segment * profile.length + row;
      vertices.setXYZ(i, vertices.getX(i) * .955, vertices.getY(i), vertices.getZ(i) * .955);
    }
  }
  geometry.computeVertexNormals();
  for (let segment = 0; segment <= segments; segment++) {
    const start = segment * profile.length;
    geometry.attributes.normal.setXYZ(start, 0, -1, 0);
    geometry.attributes.normal.setXYZ(start + profile.length - 1, 0, 1, 0);
  }
  return geometry;
}

export function isjakt(part, get, color) {
  const nickel = get(color, 'brushedNickel'), trim = get('#aca69a', 'metal');
  const foot = get('#353431', 'rubber'), diffuser = get('#fff1dc', 'diffuser');
  const baseX = product.baseOffsetX / 1000, baseR = product.baseDiameter / 2000;
  const mastX = upper.x / 1000, armX = 2 * baseX - mastX;
  const top = height / 1000, upperR = upper.diameter / 2000;
  const headX = reading.x / 1000, headY = reading.height / 1000, headR = reading.diameter / 2000;

  // 니켈 받침 아래로 검은 발이 조금 보이고, 타원형 고정판에 두 기둥이 선다.
  part.put(foot, turnedProfile([[0, 0], [baseR - .011, 0], [baseR - .007, .002],
    [baseR - .005, .007], [0, .007]]), baseX, 0, 0);
  part.put(nickel, turnedProfile([[0, .006], [baseR - .003, .006], [baseR, .008],
    [baseR, .016], [baseR - .002, .018], [.070, .021], [0, .0215]]), baseX, 0, 0);
  part.put(trim, loft([[.0205, .093, .023], [.023, .093, .023]], .011), baseX, 0, 0);
  part.leg(nickel, [mastX, .022, 0], [mastX, top - .014, 0], .0075, .0075);
  const bendStart = new THREE.Vector3(armX, .925, 0);
  part.leg(nickel, [armX, .022, 0], bendStart.toArray(), .0075, .0075);

  // 큰 원반은 위쪽이 확산판이고 아래쪽은 기둥에서 넓어지는 금속 덮개다.
  part.put(nickel, turnedProfile([[0, -.024], [.009, -.024], [.011, -.017], [.030, -.014],
    [upperR - .003, -.012], [upperR, -.010], [upperR, -.002], [upperR - .0015, -.001],
    [upperR - .003, -.002]]), mastX, top, 0);
  part.put(diffuser, turnedProfile([[upperR - .002, -.0025], [upperR - .002, -.001],
    [upperR - .004, -.0004], [.070, 0], [0, 0]]), mastX, top, 0);

  const bendEnd = new THREE.Vector3(armX + .070, 1.009, 0);
  const bend = new THREE.CubicBezierCurve3(bendStart, new THREE.Vector3(armX, .967, 0),
    new THREE.Vector3(bendEnd.x - .041, bendEnd.y - .008, 0), bendEnd);
  part.put(nickel, new THREE.TubeGeometry(bend, 24, .0061, 20, false), 0, 0, 0);
  const armHeight = x => bendEnd.y + (x - bendEnd.x) * .008 / .041;
  const sleeveX = headX - .058, tipX = headX + .022;
  part.leg(nickel, bendEnd.toArray(), [sleeveX, armHeight(sleeveX), 0], .0061, .0061);
  part.leg(trim, [sleeveX, armHeight(sleeveX), 0], [tipX, armHeight(tipX), 0], .0074, .0074);

  // 작은 원반은 암 아래의 볼 조인트에 달려 독서면을 향한다.
  part.leg(trim, [headX, headY + .017, 0], [headX, armHeight(headX), 0], .0048, .006);
  part.put(trim, new THREE.SphereGeometry(.008, 20, 12), headX, headY + .021, 0);
  part.put(nickel, turnedProfile([[headR - .0025, .002], [headR - .001, .0008],
    [headR, .002], [headR, .010], [headR - .002, .012], [.016, .015], [.009, .017],
    [0, .017]]), headX, headY, 0, pitch);
  part.put(diffuser, turnedProfile([[0, 0], [headR - .005, 0], [headR - .002, .0007],
    [headR - .002, .002]]), headX, headY, 0, pitch);

  part.box(nickel, baseX, .813, 0, armX - mastX, .078, .017, .0015);
  const knob = knurledKnob();
  for (const y of [.795, .832]) {
    part.put(foot, turnedProfile([[0, 0], [.009, 0], [.009, .002], [0, .002]], 32), baseX, y, .008, Math.PI / 2);
    part.put(trim, knob, baseX, y, .010, Math.PI / 2);
  }
}

export const isjaktLights = [
  { position: [upper.x / width, (height + 2) / height, 0], color: 0xffd6aa, intensity: 8,
    reach: 4, direction: [0, 1, 0], angle: 1.17 },
  { position: [reading.x / width, (reading.height - 2) / height, 0], color: 0xffd6aa, intensity: 3,
    reach: 2.7, direction: [0, -Math.cos(pitch), -Math.sin(pitch)], angle: .78 },
];
