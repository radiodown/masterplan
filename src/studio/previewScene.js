import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { interiorCeilingHeight, outline, roomName, rooms } from '../floorPlan84b.js';
import { makeBuilding } from '../floorPlanScene.js';
import { attachViewportMovement, panOrbit } from '../viewportMovement.js';
import { canStandAt, pointInBoundary, viewpoints } from './layout.js';
import { furnishingColor, furnishingTypes, productOf, products } from './productCatalog.js';

function makeFurniture() {
  const group = new THREE.Group();
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, .09);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const outlineGeometry = new THREE.EdgesGeometry(box);
  const outlineMaterial = new THREE.LineBasicMaterial({ color: '#d18447' });
  const selection = new THREE.LineSegments(outlineGeometry, outlineMaterial);
  const disc = new THREE.CylinderGeometry(.5, .5, 1, 32);
  const frontDisc = disc.clone().rotateX(Math.PI / 2);
  const finish = (color) => new THREE.MeshStandardMaterial({ color, roughness: .72 });
  const palette = [...Object.values(furnishingTypes), ...Object.values(products)];
  const colors = new Map([...new Set(palette.map(({ color }) => color))].map((color) => [color, finish(color)]));
  const ivory = finish('#f2e6d2'), dark = finish('#584c40'), steel = finish('#d1dbd8');
  const tintedGlass = new THREE.MeshStandardMaterial({ color: '#394449', roughness: .2, metalness: .24 });
  const charcoal = finish('#373a37');

  function add(item) {
    const parent = new THREE.Group();
    const [w, d, h] = [item.width, item.depth, item.height].map((value) => value / 1000);
    const product = productOf(item);
    const tone = colors.get(furnishingColor(item));
    parent.position.set(item.x / 1000, .018, item.z / 1000);
    parent.rotation.y = -THREE.MathUtils.degToRad(item.rotation);
    function piece(x, y, z, width, height, depth, material = tone, geometry = rounded) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.scale.set(w * width, h * height, d * depth);
      mesh.position.set(w * x, h * y, d * z);
      parent.add(mesh);
    }
    function legs(top, material = dark, legWidth = .045) {
      for (const x of [-.41, .41]) for (const z of [-.39, .39]) {
        piece(x, top / 2, z, legWidth, top, .075, material);
      }
    }
    switch (item.type) {
      case 'sofa':
        piece(0, .27, 0, 1, .37, 1);
        piece(0, .69, -.37, 1, .62, .26);
        for (const x of [-.45, .45]) piece(x, .48, .04, .1, .42, .89);
        if (product) {
          for (const x of [-.20, .20]) {
            piece(x, .51, .1, .384, .18, .72);
            piece(x, .71, -.26, .384, .48, .19);
          }
        } else {
          for (const x of [-.27, 0, .27]) piece(x, .51, .10, .263, .19, .72);
          for (const x of [-.38, .38]) piece(x, .66, -.19, .16, .29, .12, ivory);
        }
        break;
      case 'bed':
        piece(0, .21, 0, 1, .36, 1, product ? tone : dark);
        piece(0, .44, .025, .95, .21, .94, ivory);
        piece(0, .53, -.46, 1, .94, .08);
        piece(0, .555, .13, .92, .07, .67);
        for (const x of [-.23, .23]) piece(x, .595, -.29, .39, .115, .19, ivory);
        break;
      case 'table':
        piece(0, .955, 0, 1, .09, 1);
        legs(.91, product ? tone : dark, item.productId === '704.499.06' ? .075 : .045);
        if (item.productId === '704.499.06') piece(0, .46, 0, .86, .045, .84);
        break;
      case 'desk':
        piece(0, .97, 0, 1, .06, 1);
        if (product) {
          piece(.36, .47, 0, .28, .94, .95);
          piece(-.46, .47, 0, .065, .94, .93);
          piece(-.1, .885, .07, .58, .11, .83);
        } else {
          legs(.94);
          piece(.27, .79, .08, .35, .19, .72);
        }
        break;
      case 'fridge':
        piece(0, .5, -.052, 1, 1, .896, charcoal);
        for (const x of [-.253, .253]) {
          piece(x, .72, .45, .485, .56, .1);
          piece(x, .21, .45, .485, .41, .1);
        }
        break;
      case 'laundry': {
        const tower = product?.tower;
        piece(0, .50, -.028, 1, 1, .94);
        const diameter = Math.min(w * .79, h * (tower ? .37 : .66));
        for (const center of tower ? [.245, .75] : [.48]) {
          piece(0, center, .455, diameter / w, diameter / h, .084, charcoal, frontDisc);
          piece(0, center, .486, diameter * .85 / w, diameter * .85 / h, .028, tintedGlass, frontDisc);
        }
        piece(tower ? 0 : .24, tower ? .50 : .895, .463, tower ? .37 : .31, .066, .062, charcoal);
        break;
      }
      case 'robot':
        piece(0, .545, -.245, 1, .91, .51);
        piece(0, .044, 0, 1, .088, 1, charcoal);
        piece(0, .158, .14, .807, .183, .714, tone, disc);
        piece(0, .243, .11, .22, .028, .18, charcoal, disc);
        break;
      case 'closet':
      case 'console': {
        if (product && item.type === 'console') {
          for (const y of [.06, .94]) piece(0, y, 0, 1, .12, 1);
          for (const x of [-.48, -.16, .16, .48]) piece(x, .5, 0, .03, .78, 1);
          piece(0, .5, -.48, .96, .78, .03);
          break;
        }
        piece(0, .53, -.04, 1, .94, .90);
        const doors = product ? [-.333, 0, .333] : [-.25, .25];
        for (const x of doors) {
          piece(x, .53, .448, 1 / doors.length - .015, .92, .104);
          piece(x + (product ? .115 : Math.sign(-x) * .195), .55, .476, .018, .10, .048, product ? steel : dark);
        }
        break;
      }
      default:
        piece(0, .5, 0, 1, 1, 1);
    }
    group.add(parent);
  }

  return {
    group,
    update(items, selected, showSelection) {
      group.clear();
      for (const item of items) add(item);
      const item = items.find(({ id }) => id === selected);
      if (item && showSelection) {
        selection.position.set(item.x / 1000, item.height / 2000 + .022, item.z / 1000);
        selection.rotation.y = -THREE.MathUtils.degToRad(item.rotation);
        selection.scale.set(item.width / 1000 + .035, item.height / 1000 + .01, item.depth / 1000 + .035);
        group.add(selection);
      }
    },
    dispose() {
      for (const resource of [box, rounded, disc, frontDisc, outlineGeometry, outlineMaterial, ivory, dark, steel, tintedGlass, charcoal,
        ...colors.values()]) resource.dispose();
    },
  };
}

export function mountPreview(viewport, onWalkStatus) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewport.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9ece4');
  const model = new THREE.Group();
  scene.add(model);
  const building = makeBuilding(model, { openFridgeBay: true });
  const furniture = makeFurniture();
  scene.add(furniture.group);

  const ceilingGeometry = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z))));
  const ceiling = new THREE.Mesh(ceilingGeometry, new THREE.MeshBasicMaterial({ color: '#e4e0d5' }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = interiorCeilingHeight;
  scene.add(ceiling);
  scene.add(new THREE.HemisphereLight(0xfff9e8, 0x9faeab, 2.1));
  const keyLight = new THREE.DirectionalLight(0xffedd6, 1.5);
  keyLight.position.set(-8, 14, 6);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xdceafa, .6);
  fillLight.position.set(9, 5, -10);
  scene.add(fillLight);

  const orbit = new THREE.PerspectiveCamera(42, 1, .05, 110);
  const eye = new THREE.PerspectiveCamera(65, 1, .04, 80);
  const controls = new OrbitControls(orbit, viewport);
  controls.minDistance = 3;
  controls.maxDistance = 60;
  controls.maxPolarAngle = 1.48;
  let mode = 'orbit', items = [], selected = '';
  let yaw = 0, pitch = 0, eyeHeight = 1.6;
  let pointer, roomId = 'living';
  let size = [1, 1];

  function render() {
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    if (mode === 'walk') building.setWalkPosition(eye.position);
    renderer.render(scene, mode === 'walk' ? eye : orbit);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height) return;
    size = [width, height];
    for (const camera of [orbit, eye]) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    renderer.setSize(width, height, false);
    render();
  }

  function resetOrbit() {
    controls.target.set(4.48, .25, 8.85);
    const offset = new THREE.Vector3(10, 18, 15).multiplyScalar(Math.max(.91, .88 * size[1] / size[0]));
    orbit.position.copy(controls.target).add(offset);
    controls.update();
    render();
  }

  function orient() {
    eye.position.y = eyeHeight;
    eye.lookAt(eye.position.x + Math.sin(yaw) * Math.cos(pitch), eyeHeight + Math.sin(pitch),
      eye.position.z - Math.cos(yaw) * Math.cos(pitch));
    render();
  }

  function jump(id) {
    const [x, z, angle, tilt = 0] = viewpoints[id];
    const room = rooms.find((candidate) => candidate.id === id);
    const offsets = [0, .2, -.2, .4, -.4, .6, -.6, .8, -.8, 1, -1, 1.4, -1.4, 1.8, -1.8];
    for (const dz of offsets) {
      for (const dx of offsets) {
        if (pointInBoundary(x + dx, z + dz, room.boundary) && canStandAt(x + dx, z + dz, items)) {
          eye.position.set(x + dx, eyeHeight, z + dz);
          yaw = THREE.MathUtils.degToRad(angle);
          pitch = THREE.MathUtils.degToRad(tilt);
          onWalkStatus('');
          orient();
          return true;
        }
      }
    }
    onWalkStatus(`${roomName(room)}: 설 수 있는 공간을 찾지 못했어요.`);
    return false;
  }

  function step(side, forward, distance = .35) {
    const dx = Math.sin(yaw) * forward + Math.cos(yaw) * side;
    const dz = -Math.cos(yaw) * forward + Math.sin(yaw) * side;
    const subdivisions = Math.ceil(distance / .065);
    const length = Math.hypot(dx, dz);
    const deltaX = dx * distance / length / subdivisions, deltaZ = dz * distance / length / subdivisions;
    for (let index = 0; index < subdivisions; index++) {
      const { x, z } = eye.position;
      if (canStandAt(x + deltaX, z, items)) eye.position.x += deltaX;
      if (canStandAt(eye.position.x, z + deltaZ, items)) eye.position.z += deltaZ;
    }
    orient();
  }

  function startLook(event) {
    if (!event.isPrimary || event.button !== 0) return;
    viewport.focus({ preventScroll: true });
    if (mode !== 'walk') return;
    pointer = [event.clientX, event.clientY, event.pointerId];
    viewport.setPointerCapture(event.pointerId);
  }

  function look(event) {
    if (mode !== 'walk' || pointer?.[2] !== event.pointerId) return;
    yaw += (event.clientX - pointer[0]) * .0044;
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - pointer[1]) * .0044, -1.38, 1.38);
    pointer = [event.clientX, event.clientY, event.pointerId];
    orient();
  }

  function endLook(event) { if (pointer?.[2] === event.pointerId) pointer = undefined; }
  const movement = attachViewportMovement(viewport, () => mode, (side, forward, seconds) => {
    if (mode === 'walk') step(side, forward, seconds * 1.85);
    else panOrbit(controls, side, forward, seconds);
  });
  const handlers = { pointerdown: startLook, pointermove: look, lostpointercapture: endLook };
  for (const [event, handler] of Object.entries(handlers)) viewport.addEventListener(event, handler);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  controls.addEventListener('change', render);
  building.setHeight(false);
  ceiling.visible = false;
  resize();
  resetOrbit();

  return {
    setMode(nextMode, id) {
      if (nextMode === mode && id === roomId) return;
      const changedMode = nextMode !== mode;
      mode = nextMode;
      roomId = id;
      controls.enabled = mode === 'orbit';
      movement.stop();
      if (mode === 'plan') return;
      const walking = mode === 'walk';
      building.setHeight(walking, { indoors: walking });
      ceiling.visible = walking;
      furniture.update(items, selected, !walking);
      if (walking && !jump(roomId) && changedMode) {
        const alternative = rooms.find(({ id }) => id !== roomId && canStandAt(...viewpoints[id].slice(0, 2), items));
        if (alternative) {
          jump(alternative.id);
          onWalkStatus(`요청한 공간이 가구로 막혀 ${roomName(alternative)}에서 시작했어요.`);
        } else {
          const [x, z, angle, tilt = 0] = viewpoints[roomId];
          eye.position.set(x, eyeHeight, z);
          yaw = THREE.MathUtils.degToRad(angle);
          pitch = THREE.MathUtils.degToRad(tilt);
          orient();
        }
      }
      resize();
    },
    setFurniture(nextItems, nextSelected) {
      items = nextItems;
      selected = nextSelected;
      furniture.update(items, selected, mode === 'orbit');
      if (mode === 'walk' && !canStandAt(eye.position.x, eye.position.z, items)) jump(roomId);
      render();
    },
    setEye(height, angle) {
      eyeHeight = height / 100;
      eye.fov = angle;
      eye.updateProjectionMatrix();
      orient();
    },
    shiftView(factor) {
      const offset = orbit.position.clone().sub(controls.target);
      offset.setLength(THREE.MathUtils.clamp(offset.length() / factor, controls.minDistance, controls.maxDistance));
      orbit.position.copy(controls.target).add(offset);
      controls.update();
    },
    reset() { if (mode === 'walk') jump(roomId); else resetOrbit(); },
    step(side, forward) { if (mode === 'walk') step(side, forward); },
    turn(radians) { yaw += radians; orient(); },
    dispose() {
      observer.disconnect();
      movement.dispose();
      controls.removeEventListener('change', render);
      controls.dispose();
      for (const [event, handler] of Object.entries(handlers)) viewport.removeEventListener(event, handler);
      furniture.dispose();
      building.dispose();
      ceilingGeometry.dispose();
      ceiling.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
