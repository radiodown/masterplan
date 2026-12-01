import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { showerScreenLayout } from './floorPlan84b.js';

// 고정 유리에는 비스듬히 볼수록 세면대와 조명이 또렷하게 비칩니다.
const screenShader = {
  name: 'ShowerGlassReflection',
  uniforms: Reflector.ReflectorShader.uniforms,
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 toEye;
    varying vec3 faceNormal;
    void main() {
      vec4 eyePosition = modelViewMatrix * vec4(position, 1.0);
      projected = textureMatrix * vec4(position, 1.0);
      toEye = -eyePosition.xyz;
      faceNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * eyePosition;
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec4 projected;
    varying vec3 toEye;
    varying vec3 faceNormal;
    void main() {
      float facing = clamp(dot(normalize(toEye), normalize(faceNormal)), 0.0, 1.0);
      float reflection = 0.078 + 0.83 * pow(1.0 - facing, 2.8);
      gl_FragColor = vec4(texture2DProj(tDiffuse, projected).rgb, reflection);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

function rainSprayPlate() {
  const half = .126;
  const face = new THREE.Shape();
  face.moveTo(-half, -half).lineTo(half, -half).lineTo(half, half).lineTo(-half, half).closePath();
  for (let row = -5; row <= 5; row++) {
    for (let col = -5; col <= 5; col++) {
      const nozzle = new THREE.Path();
      nozzle.absarc(col * .021, row * .021, .0025, 0, Math.PI * 2, true);
      face.holes.push(nozzle);
    }
  }
  return new THREE.ShapeGeometry(face, 5).rotateX(Math.PI / 2);
}

export function addShowerEnclosure(room, plan, finishes, { mesh, block, rounded, rod, floorDrain, handShower }) {
  const { chrome, satin, stone, shadow, clearGlass, glassEdge } = finishes;
  const { start, end, hinge, z, length, angle } = showerScreenLayout(plan);
  const wallX = Math.abs(plan.wetWallX - plan.plumbingX);
  const width = Math.abs(plan.oppositeX - plan.plumbingX);
  const bottom = .038, top = 2.19;

  function panel(group, left, right) {
    const pane = mesh(new THREE.PlaneGeometry(right - left, top - bottom), clearGlass);
    pane.position.set((left + right) / 2, (bottom + top) / 2, 0);
    group.add(pane);
    for (const x of [left, right - .003]) group.add(block([x, -.004, x + .003, .004], bottom, top, glassEdge));
    for (const y of [bottom, top - .003]) group.add(block([left, -.004, right, .004], y, y + .003, glassEdge));
  }

  const fixed = new THREE.Group(), door = new THREE.Group();
  fixed.position.z = z;
  door.position.set(hinge, 0, z);
  door.rotation.y = -angle;
  room.add(fixed, door);
  panel(fixed, start, end);
  panel(door, -length, 0);
  rounded([wallX, z - .022, width, z + .022], .0155, .031, .004, stone);
  fixed.add(block([wallX, -.010, start + .009, .010], .031, top + .002, satin));
  fixed.add(block([start, -.009, end, .009], .031, .049, satin));
  fixed.add(block([start, -.007, end, .007], top - .009, top + .001, chrome));
  fixed.add(rounded([end - .004, -.006, end + .004, .006], bottom, top, .002, chrome));
  const reflection = new Reflector(new THREE.PlaneGeometry(end - start, top - bottom), {
    shader: screenShader, textureWidth: 512, textureHeight: 512, clipBias: .001, multisample: 0,
  });
  reflection.position.set((start + end) / 2, (bottom + top) / 2, .0045);
  reflection.material.transparent = true;
  reflection.material.depthWrite = false;
  reflection.renderOrder = 1;
  fixed.add(reflection);

  for (const y of [.36, 1.84]) {
    fixed.add(rounded([width - .013, -.035, width, .035], y - .048, y + .048, .003, satin));
    fixed.add(rod([hinge, y, 0], [width - .009, y, 0], .014, chrome));
    door.add(rounded([-.063, -.010, -.003, .010], y - .030, y + .030, .004, chrome));
    door.add(rod([0, y - .037, 0], [0, y + .037, 0], .012, satin));
  }
  const handleX = .071 - length;
  for (const side of [-1, 1]) {
    for (const y of [1.01, 1.18]) {
      door.add(rod([handleX, y, side * .004], [handleX, y, side * .012], .016, satin));
      door.add(rod([handleX, y, side * .012], [handleX, y, side * .047], .009, chrome));
    }
    door.add(rod([handleX, .996, side * .047], [handleX, 1.194, side * .047], .010, chrome));
  }

  const mixerZ = .445, mixerX = wallX + .095, mixerY = 1.025;
  for (const offset of [-.075, .075]) {
    rod([wallX, mixerY, mixerZ + offset], [wallX + .012, mixerY, mixerZ + offset], .035, satin);
    rod([wallX + .012, mixerY, mixerZ + offset], [mixerX, mixerY, mixerZ + offset], .018, chrome);
  }
  rod([mixerX, mixerY, mixerZ - .145], [mixerX, mixerY, mixerZ + .145], .026, chrome);
  for (const side of [-1, 1]) {
    rod([mixerX, mixerY, mixerZ + side * .109], [mixerX, mixerY, mixerZ + side * .113], .027, shadow);
    rod([mixerX, mixerY, mixerZ + side * .114], [mixerX, mixerY, mixerZ + side * .151], .029, satin);
  }
  const headX = wallX + .46;
  for (const y of [1.24, 1.97]) {
    rod([wallX, y, mixerZ], [wallX + .01, y, mixerZ], .027, satin);
    rod([wallX + .01, y, mixerZ], [mixerX, y, mixerZ], .012, chrome);
  }
  const pipe = new THREE.CurvePath();
  const v = (x, y) => new THREE.Vector3(x, y, mixerZ);
  pipe.add(new THREE.LineCurve3(v(mixerX, mixerY), v(mixerX, 2.118)));
  pipe.add(new THREE.QuadraticBezierCurve3(v(mixerX, 2.118), v(mixerX, 2.173), v(mixerX + .055, 2.173)));
  pipe.add(new THREE.LineCurve3(v(mixerX + .055, 2.173), v(headX - .025, 2.173)));
  pipe.add(new THREE.QuadraticBezierCurve3(v(headX - .025, 2.173), v(headX, 2.173), v(headX, 2.148)));
  mesh(new THREE.TubeGeometry(pipe, 80, .012, 14, false), chrome);
  rod([headX, 2.124, mixerZ], [headX, 2.15, mixerZ], .015, satin);
  rounded([headX - .132, mixerZ - .132, headX + .132, mixerZ + .132], 2.110, 2.125, .005, chrome);
  block([headX - .126, mixerZ - .126, headX + .126, mixerZ + .126], 2.108, 2.111, shadow);
  mesh(rainSprayPlate(), satin).position.set(headX, 2.1075, mixerZ);
  handShower(mixerX, mixerY, mixerZ - .067, mixerZ, 1.82);
  const shelfFace = new THREE.Shape(), radius = .215, shelfY = 1.17;
  shelfFace.moveTo(0, 0).lineTo(radius, 0).absarc(0, 0, radius, 0, Math.PI / 2, false).closePath();
  for (const [x, depth] of [[.04, .04], [.04, .10], [.10, .04], [.10, .10], [.046, .16], [.16, .046]]) {
    const hole = new THREE.Path();
    hole.absarc(x, depth, .0035, 0, Math.PI * 2, true);
    shelfFace.holes.push(hole);
  }
  const shelf = mesh(new THREE.ExtrudeGeometry(shelfFace, { depth: .005, bevelEnabled: false, curveSegments: 24 }), satin);
  shelf.rotation.x = Math.PI / 2;
  shelf.position.set(wallX + .004, shelfY, .004);
  const lip = new THREE.Shape();
  lip.absarc(0, 0, radius, 0, Math.PI / 2, false);
  lip.absarc(0, 0, radius - .004, Math.PI / 2, 0, true);
  lip.closePath();
  const edge = mesh(new THREE.ExtrudeGeometry(lip, { depth: .018, bevelEnabled: false, curveSegments: 24 }), chrome);
  edge.rotation.x = Math.PI / 2;
  edge.position.copy(shelf.position);
  edge.position.y += .018;
  rounded([wallX, .090, wallX + .023, .131], shelfY - .012, shelfY + .009, .003, chrome);
  rounded([wallX + .09, 0, wallX + .131, .023], shelfY - .012, shelfY + .009, .003, chrome);
  floorDrain(wallX + .23, .65, shadow, satin);
  return reflection;
}
