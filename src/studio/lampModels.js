import * as THREE from 'three';
import { turnedProfile } from './furnitureGeometry.js';
import { isjakt, isjaktLights } from './isjaktModel.js';

function nessino(part, get, color) {
  const resin = get(color, 'lacquer'), warm = get('#ffc478', 'diffuser');
  part.put(resin, turnedProfile([[0, 0], [.058, 0], [.0625, .003], [.062, .009], [.053, .014],
    [.041, .023], [.031, .043], [.026, .079], [.025, .111], [.031, .138], [.045, .156], [0, .156]]), 0, 0, 0);
  part.put(resin, turnedProfile([[.154, .133], [.159, .133], [.160, .137], [.157, .15],
    [.15, .165], [.138, .183], [.121, .201], [.099, .215], [.078, .222], [.059, .223],
    [.044, .22], [.030, .213], [.017, .207], [0, .206]]), 0, 0, 0);
  part.put(warm, turnedProfile([[0, .155], [.034, .165], [.073, .177], [.11, .167], [.14, .15], [.156, .134]]), 0, 0, 0);
  for (const [x, z] of [[.082, 0], [-.082, 0], [0, .082], [0, -.082]]) {
    part.put(warm, new THREE.SphereGeometry(.017, 16, 12).scale(1.45, .76, 1), x, .146, z);
  }
}

function tolomeo(part, get, color) {
  const aluminium = get(color, 'metal'), rim = get('#777c79', 'satin'), cable = get('#555955', 'rubber');
  const base = [-.14, .042, 0], elbow = [-.202, .34, 0], hinge = [.135, .337, 0];
  part.put(aluminium, turnedProfile([[0, 0], [.082, 0], [.085, .004], [.084, .009], [.075, .012], [.022, .016], [0, .016]]), base[0], 0, 0);
  part.leg(rim, [base[0], .012, 0], base, .014, .011);
  for (const z of [-.006, .006]) {
    part.leg(aluminium, [base[0], base[1], z], [elbow[0], elbow[1], z], .0048, .0048);
    part.leg(aluminium, [elbow[0], elbow[1], z], [hinge[0], hinge[1], z], .0046, .0038);
  }
  part.leg(cable, [base[0] - .015, .049, 0], [elbow[0] - .014, elbow[1] - .006, 0], .0013, .0013);
  part.leg(cable, [elbow[0] + .009, elbow[1] + .015, 0], [hinge[0] - .006, hinge[1] + .005, 0], .0013, .0013);
  for (const [x, y] of [base, elbow, hinge]) {
    part.leg(rim, [x, y, -.013], [x, y, .013], .011, .011);
    part.leg(aluminium, [x, y, .013], [x, y, .015], .006, .006);
  }
  const lip = [.173, .27, 0], tilt = .49;
  const shade = turnedProfile([[.055, .002], [.058, 0], [.059, .004], [.055, .016], [.034, .052],
    [.021, .065], [.019, .082], [0, .082]]).rotateZ(tilt);
  part.put(aluminium, shade, ...lip);
  const lining = turnedProfile([[0, .048], [.022, .047], [.046, .021], [.055, .002]]).rotateZ(tilt);
  part.put(get('#fff0d9', 'diffuser'), lining, ...lip);
  part.leg(rim, [hinge[0], hinge[1], 0], [.135, .364, 0], .003, .003);
}

function ilio(part, get, color) {
  const metal = get(color, 'lacquer');
  part.box(metal, 0, .005, 0, .300, .010, .300, .004);
  part.put(metal, turnedProfile([[.041, .010], [.045, .014], [.045, 1.748], [.044, 1.750], [.040, 1.750],
    [.039, 1.713]]), 0, 0, 0);
  part.put(get('#ffdfad', 'diffuser'), new THREE.CylinderGeometry(.0395, .0395, .003, 48), 0, 1.714, 0);
  part.box(get('#793530', 'satin'), 0, 1.11, .044, .012, .033, .003, .001);
}

function castore(part, get) {
  part.put(get('#fff1dc', 'diffuser'), new THREE.SphereGeometry(.125, 48, 32), 0, .125, 0);
  part.put(get('#f0e9db', 'satin'), turnedProfile([[.046, .24], [.034, .258], [.025, .282], [.017, .329],
    [.010, .423], [.006, .533], [.004, .62], [0, .62]]), 0, 0, 0);
  part.leg(get('#a9aaa1', 'suspensionCord'), [0, .619, 0], [0, .696, 0], .0016, .0016);
  part.put(get('#e7e5de', 'canopy'), turnedProfile([[0, .691], [.045, .691], [.067, .697], [.075, .707],
    [.075, .719], [.07, .72], [0, .72]]), 0, 0, 0);
}

// 의자 옆에서 팔을 뻗어 아래로 비추는 브라스 리딩 램프. 받침 중심은 모델 중심에서 -0.13 m.
function readingArm(part, get, color) {
  const brass = get(color, 'metal'), dark = get('#2a2724', 'satin'), cable = get('#3b3733', 'rubber');
  part.put(brass, turnedProfile([[0, 0], [.14, 0], [.142, .006], [.138, .018], [.12, .022], [0, .022]]), -.13, 0, 0);
  part.leg(brass, [-.13, .02, 0], [-.13, 1.28, 0], .011, .011);
  part.put(dark, new THREE.SphereGeometry(.018, 20, 14), -.13, 1.28, 0);
  part.leg(brass, [-.13, 1.28, 0], [.17, 1.325, 0], .008, .008);
  part.leg(cable, [-.12, .03, .012], [-.12, 1.26, .012], .002, .002);
  part.put(brass, turnedProfile([[.1, 0], [.102, .004], [.092, .05], [.064, .088], [.03, .108], [0, .112]]), .17, 1.222, 0);
  part.put(get('#fff0d9', 'diffuser'), turnedProfile([[0, .095], [.05, .075], [.086, .035], [.098, .004]]), .17, 1.222, 0);
}

const designs = { nessino, 'tolomeo-micro': tolomeo, ilio, castore, isjakt, 'reading-arm': readingArm };
export function lamp(part, { model, get, color }) {
  (designs[model] ?? nessino)(part, get, color);
}

// 광원 위치는 정규화된 모델 좌표, 조사 방향은 제품 기본 자세의 로컬 좌표다.
const sources = {
  nessino: [{ position: [0, .575, 0], color: 0xffc27a, intensity: 1.3, reach: 2.3 }],
  'tolomeo-micro': [{ position: [.397, .715, 0], color: 0xffe1ba, intensity: 2.2, reach: 2.6, direction: [.47, -.88, 0], angle: .80 }],
  ilio: [{ position: [0, 1.003, 0], color: 0xffdbab, intensity: 8.5, reach: 4, direction: [0, 1, 0], angle: .89 }],
  castore: [{ position: [0, .125 / .72, 0], color: 0xffe3bf, intensity: 3.7, reach: 3.5 }],
  isjakt: isjaktLights,
  'reading-arm': [{ position: [.17 / .54, 1.2 / 1.34, 0], color: 0xffd9a8, intensity: 3.2, reach: 3, direction: [0, -1, 0], angle: .75 }],
};

export function attachLampLight(root, product, spec = sources[product.model][0]) {
  const light = spec.direction
    ? new THREE.SpotLight(spec.color, spec.intensity, spec.reach, spec.angle, .6)
    : new THREE.PointLight(spec.color, spec.intensity, spec.reach);
  light.position.fromArray(spec.position);
  if (light.isSpotLight) {
    const [w, d, h] = product.size.map(n => n / 1000);
    const [x, y, z] = spec.direction;
    light.target.position.copy(light.position).add(new THREE.Vector3(x / w, y / h, z / d));
    root.add(light.target);
  }
  root.add(light);
  return light;
}

export function attachLampLights(root, product) {
  return sources[product.model].map(spec => attachLampLight(root, product, spec));
}

export function setSuspensionLength(root, extra) {
  for (const mesh of root.children) {
    if (mesh.material?.name === 'canopy') mesh.position.y = extra;
    if (mesh.material?.name === 'suspensionCord') {
      const { min, max } = mesh.geometry.boundingBox;
      mesh.scale.y = 1 + extra / (max.y - min.y);
      mesh.position.y = min.y * (1 - mesh.scale.y);
    }
  }
}
