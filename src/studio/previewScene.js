import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { roomName, rooms } from '../floorPlan84b.js';
import { lightInterior } from '../interiorLighting.js';
import { makeBuilding } from '../floorPlanScene.js';
import { attachViewportMovement, panOrbit } from '../viewportMovement.js';
import { createFrameRequest } from '../renderFrame.js';
import { canStandAt, mountingOf, pointInBoundary, viewpoints } from './layout.js';
import { furnishingColor, productOf } from './productCatalog.js';
import { makeFurnitureModels } from './furnitureModels.js';
import { attachLampLight, setSuspensionLength } from './lampModels.js';

function makeFurniture(lightCapacity) {
  const group = new THREE.Group(), instances = new Map();
  const models = makeFurnitureModels();
  const powered = [];
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, .09);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const selection = new THREE.LineSegments(new THREE.EdgesGeometry(unitBox), new THREE.LineBasicMaterial({ color: '#d18447' }));
  unitBox.dispose();
  selection.visible = false;
  group.add(selection);

  const disc = new THREE.CylinderGeometry(.5, .5, 1, 40);
  const frontDisc = disc.clone().rotateX(Math.PI / 2);
  const colors = new Map();
  function finish(color) {
    if (!colors.has(color)) colors.set(color, new THREE.MeshStandardMaterial({ color, roughness: .6 }));
    return colors.get(color);
  }
  const glass = new THREE.MeshStandardMaterial({ color: '#394449', roughness: .2, metalness: .24 });
  const charcoal = finish('#373a37');

  function applianceOrCustom(item) {
    const root = new THREE.Group();
    const tone = finish(furnishingColor(item));
    function piece(x, y, z, w, h, d, material = tone, geometry = rounded) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    if (item.type === 'fridge') {
      piece(0, .5, -.052, 1, 1, .896, charcoal);
      for (const x of [-.253, .253]) {
        piece(x, .72, .45, .485, .56, .1);
        piece(x, .21, .45, .485, .41, .1);
      }
    } else if (item.type === 'laundry') {
      const tower = productOf(item)?.tower;
      piece(0, .5, -.028, 1, 1, .94);
      const diameter = Math.min(item.width * .79, item.height * (tower ? .37 : .66));
      for (const center of tower ? [.245, .75] : [.48]) {
        piece(0, center, .455, diameter / item.width, diameter / item.height, .084, charcoal, frontDisc);
        piece(0, center, .486, diameter * .85 / item.width, diameter * .85 / item.height, .028, glass, frontDisc);
      }
      piece(tower ? 0 : .24, tower ? .50 : .895, .463, tower ? .37 : .31, .066, .062, charcoal);
    } else if (item.type === 'robot') {
      piece(0, .545, -.245, 1, .91, .51);
      piece(0, .044, 0, 1, .088, 1, charcoal);
      piece(0, .158, .14, .807, .183, .714, tone, disc);
      piece(0, .243, .11, .22, .028, .18, charcoal, disc);
    } else {
      piece(0, .5, 0, 1, 1, 1);
    }
    return root;
  }

  return {
    group,
    update(items) {
      const ids = new Set(items.map(item => item.id));
      for (const [id, instance] of instances) {
        if (!ids.has(id)) {
          group.remove(instance.root);
          instances.delete(id);
        }
      }
      powered.length = 0;
      for (const item of items) {
        const product = productOf(item), key = product ? item.productId : item.type;
        const aspect = item.type === 'laundry' ? item.width / item.height : 1;
        let instance = instances.get(item.id);
        if (!instance || instance.key !== key || instance.aspect !== aspect) {
          if (instance) group.remove(instance.root);
          const root = models.create(item) ?? applianceOrCustom(item);
          instance = { key, aspect, root, light: product?.mount && attachLampLight(root, product) };
          instances.set(item.id, instance);
          group.add(root);
        }
        const { root } = instance;
        const x = item.x / 1000, z = item.z / 1000;
        const mount = mountingOf(item, items);
        instance.height = mount.height / 1000;
        root.position.set(x, mount.bottom / 1000, z);
        root.rotation.y = -THREE.MathUtils.degToRad(item.rotation);
        root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
        if (instance.light) {
          const on = item.lightOn !== false;
          models.setLightOn(root, on);
          instance.light.visible = on;
          instance.room = rooms.find(room => pointInBoundary(x, z, room.boundary))?.id;
          if (on) powered.push(instance);
          if (product.mount === 'ceiling') setSuspensionLength(root, mount.height / item.height - 1);
        }
      }
    },
    select(id) {
      const instance = instances.get(id);
      selection.visible = Boolean(instance);
      if (!instance) return;
      const { root, height } = instance;
      selection.position.copy(root.position);
      selection.position.y += height / 2;
      selection.rotation.copy(root.rotation);
      selection.scale.set(root.scale.x + .035, height + .01, root.scale.z + .035);
    },
    lightView(position, roomId) {
      const openPlan = id => id === 'living' || id === 'kitchen';
      const nearby = powered.filter(instance => {
        const visible = !roomId || instance.room === roomId || (openPlan(roomId) && openPlan(instance.room));
        instance.light.visible = visible;
        return visible;
      });
      if (nearby.length > lightCapacity) {
        nearby.sort((a, b) => a.root.position.distanceToSquared(position) - b.root.position.distanceToSquared(position));
        for (const instance of nearby.slice(lightCapacity)) instance.light.visible = false;
      }
    },
    dispose() {
      models.dispose();
      for (const resource of [rounded, disc, frontDisc, selection.geometry, selection.material, glass, ...colors.values()]) resource.dispose();
      instances.clear();
      group.clear();
    },
  };
}

export function mountPreview(viewport, onWalkStatus) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewport.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9e7e1');
  const lighting = lightInterior(scene, renderer, { walkthrough: true });
  const model = new THREE.Group();
  scene.add(model);
  const building = makeBuilding(model, { openFridgeBay: true,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), onFinishLoad: requestRender });
  // 기본 실내 조명과 PBR 재질에 필요한 공간을 제외하고 기기의 셰이더 한도 안에서 등기구를 그린다.
  const furniture = makeFurniture(Math.max(4, Math.floor((renderer.capabilities.maxFragmentUniforms - 160) / 16)));
  scene.add(furniture.group);

  const orbit = new THREE.PerspectiveCamera(42, 1, .05, 110);
  const eye = new THREE.PerspectiveCamera(65, 1, .04, 80);
  const controls = new OrbitControls(orbit, viewport);
  controls.minDistance = 3;
  controls.maxDistance = 60;
  controls.maxPolarAngle = 1.48;
  controls.enabled = false;
  let mode = 'plan', items = [], selected = '';
  let yaw = 0, pitch = 0, eyeHeight = 1.6;
  let pointer, roomId = 'living';
  let size = [0, 0];
  let appliedItems;
  let lightingDirty = true;
  let needsRender = false;
  const lastLightPosition = new THREE.Vector3();

  const frame = createFrameRequest(time => {
    movement.advance(time);
    if (!needsRender || mode === 'plan' || viewport.hidden || !size[0]) return;
    needsRender = false;
    const walking = mode === 'walk';
    const position = walking ? eye.position : controls.target;
    if (lightingDirty || !position.equals(lastLightPosition)) {
      let room;
      if (walking) {
        building.setWalkPosition(position);
        room = rooms.find(room => pointInBoundary(position.x, position.z, room.boundary))
          ?? rooms.find(room => room.id === roomId);
      }
      lighting.setRoom(room);
      furniture.lightView(position, room?.id);
      lastLightPosition.copy(position);
      lightingDirty = false;
    }
    renderer.render(scene, walking ? eye : orbit);
  });

  function requestRender() {
    if (mode === 'plan') return;
    needsRender = true;
    frame.request();
  }

  function syncFurniture() {
    if (appliedItems !== items) {
      furniture.update(items);
      appliedItems = items;
      lightingDirty = true;
      lighting.updateShadows();
    }
    furniture.select(mode === 'orbit' ? selected : undefined);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = viewport;
    if (!width || !height || (width === size[0] && height === size[1])) return;
    size = [width, height];
    for (const camera of [orbit, eye]) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    renderer.setSize(width, height, false);
    requestRender();
  }

  function resetOrbit() {
    controls.target.set(4.48, .25, 8.85);
    const offset = new THREE.Vector3(10, 18, 15).multiplyScalar(Math.max(.91, .88 / orbit.aspect));
    orbit.position.copy(controls.target).add(offset);
    controls.update();
    requestRender();
  }

  function orient() {
    eye.position.y = eyeHeight;
    eye.lookAt(eye.position.x + Math.sin(yaw) * Math.cos(pitch), eyeHeight + Math.sin(pitch),
      eye.position.z - Math.cos(yaw) * Math.cos(pitch));
    requestRender();
  }

  function jump(id) {
    const [x, z, angle, tilt = 0] = viewpoints[id];
    const room = rooms.find((candidate) => candidate.id === id);
    const offsets = [0, .2, -.2, .4, -.4, .6, -.6, .8, -.8, 1, -1, 1.4, -1.4, 1.8, -1.8];
    for (const dz of offsets) {
      for (const dx of offsets) {
        if (pointInBoundary(x + dx, z + dz, room.boundary) && canStandAt(x + dx, z + dz, items, eyeHeight + .10)) {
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
    const startX = eye.position.x, startZ = eye.position.z;
    for (let index = 0; index < subdivisions; index++) {
      const { x, z } = eye.position;
      if (canStandAt(x + deltaX, z, items, eyeHeight + .10)) eye.position.x += deltaX;
      if (canStandAt(eye.position.x, z + deltaZ, items, eyeHeight + .10)) eye.position.z += deltaZ;
    }
    if (eye.position.x !== startX || eye.position.z !== startZ) requestRender();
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
  }, frame.request);
  const handlers = { pointerdown: startLook, pointermove: look, lostpointercapture: endLook };
  for (const [event, handler] of Object.entries(handlers)) viewport.addEventListener(event, handler);
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);
  controls.addEventListener('change', requestRender);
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
      if (mode === 'plan') { frame.cancel(); return; }
      const walking = mode === 'walk';
      lightingDirty = true;
      if (changedMode) {
        building.setHeight(walking, { indoors: walking });
        lighting.updateShadows();
        syncFurniture();
      }
      if (walking && !jump(roomId) && changedMode) {
        const alternative = rooms.find(({ id }) => id !== roomId && canStandAt(...viewpoints[id].slice(0, 2), items, eyeHeight + .10));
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
      requestRender();
    },
    setFurniture(nextItems, nextSelected) {
      const changed = items !== nextItems;
      items = nextItems;
      selected = nextSelected;
      if (mode === 'plan' || (mode === 'walk' && !changed)) return;
      syncFurniture();
      if (mode === 'walk' && !canStandAt(eye.position.x, eye.position.z, items, eyeHeight + .10)) jump(roomId);
      requestRender();
    },
    setEye(height, angle) {
      eyeHeight = height / 100;
      eye.fov = angle;
      eye.updateProjectionMatrix();
      if (mode !== 'walk') return;
      if (!canStandAt(eye.position.x, eye.position.z, items, eyeHeight + .10) && jump(roomId)) return;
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
      frame.cancel();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      for (const [event, handler] of Object.entries(handlers)) viewport.removeEventListener(event, handler);
      furniture.dispose();
      building.dispose();
      lighting.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
