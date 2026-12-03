import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { roomName, rooms } from '../floorPlan84b.js';
import { lightInterior } from '../interiorLighting.js';
import { makeBuilding } from '../floorPlanScene.js';
import { attachViewportMovement, panOrbit } from '../viewportMovement.js';
import { createFrameRequest } from '../renderFrame.js';
import { createWalkRenderer } from './walkRenderer.js';
import { canStandAt, doorBlocksWalker, pointInBoundary, startViewpoint, viewpoints } from './layout.js';
import { makeFurniture } from './furnitureScene.js';

async function uploadWalkTextures(renderer, scene, isCurrent) {
  const textures = new Set();
  function collect(texture) {
    if (texture?.isTexture && texture.image && !texture.isRenderTargetTexture) textures.add(texture);
  }
  scene.traverse(object => {
    if (!object.material) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      for (const value of Object.values(material)) collect(value);
      if (material.uniforms) for (const uniform of Object.values(material.uniforms)) collect(uniform.value);
    }
  });
  let start = performance.now();
  for (const texture of textures) {
    renderer.initTexture(texture);
    if (performance.now() - start >= 8) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (!isCurrent()) return;
      start = performance.now();
    }
  }
}

export function mountPreview(viewport, onWalkStatus, onWalkReady, onPickRoom) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewport.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9e7e1');
  const lighting = lightInterior(scene, renderer, { walkthrough: true });
  const model = new THREE.Group();
  scene.add(model);
  let mode;
  let finishesLoaded = false;
  const building = makeBuilding(model, { openFridgeBay: true, openDishwasherBay: true, includeUtilityWasher: false,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), onFinishLoad() {
      finishesLoaded = true;
      requestRender();
    }, onDoorStateChange: requestRender });
  const furniture = makeFurniture(renderer);
  scene.add(furniture.group);
  const walkRenderer = createWalkRenderer(renderer, scene);

  const orbit = new THREE.PerspectiveCamera(42, 1, .05, 110);
  const eye = new THREE.PerspectiveCamera(65, 1, .04, 80);
  const controls = new OrbitControls(orbit, viewport);
  controls.minDistance = 3;
  controls.maxDistance = 60;
  controls.maxPolarAngle = 1.48;
  controls.enabled = false;
  let items = [], selected = '';
  let yaw = 0, pitch = 0, eyeHeight = 1.6;
  let pointer, roomId = 'living';
  let tapStart;
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const floorRay = new THREE.Raycaster();
  const doorRay = new THREE.Raycaster();
  const pickPoint = new THREE.Vector2();
  let size = [0, 0];
  let appliedItems;
  let lightingDirty = true;
  let needsRender = false;
  let disposed = false, walkReady = false, enteringView = false;
  let prepared = new Map(), lightKey;
  let nextRoom = 0, warmTimer;
  const samplePosition = new THREE.Vector3();
  const lastLightPosition = new THREE.Vector3();

  function setWalkReady(ready) {
    if (ready === walkReady) return;
    walkReady = ready;
    onWalkReady(ready);
  }

  function walkLightKey() {
    // The sun and hemisphere are fixed. Three compiles a variant for each count of local lights.
    let areas = 0, points = 0, spots = 0;
    scene.traverseVisible(object => {
      if (object.isRectAreaLight) areas++;
      if (object.isPointLight) points++;
      if (object.isSpotLight) spots++;
    });
    return [areas, points, spots].join('/');
  }

  function setWalkLighting(position, room = rooms.find(room => pointInBoundary(position.x, position.z, room.boundary))
    ?? rooms.find(room => room.id === roomId)) {
    building.setWalkPosition(position);
    lighting.setRoom(room);
    furniture.lightView(position, room?.id);
  }

  async function prepareWalk(key) {
    const cache = prepared;
    const first = cache.size === 0;
    cache.set(key, 'compiling');
    try {
      await renderer.compileAsync(scene, eye);
      const isCurrent = () => !disposed && prepared === cache;
      if (first && isCurrent()) await uploadWalkTextures(renderer, scene, isCurrent);
    } catch (error) {
      // A driver without working precompilation can still render on first use.
      console.warn('1인칭 셰이더 사전 준비를 마치지 못했습니다.', error);
    } finally {
      if (!disposed && cache === prepared) {
        cache.set(key, 'ready');
        if (key === lightKey && mode !== 'orbit') requestRender();
        else scheduleRoomWarmup();
      }
    }
  }

  function warmNextRoom() {
    warmTimer = undefined;
    if (mode !== 'plan' || !walkReady || [...prepared.values()].includes('compiling')) return;
    while (nextRoom < rooms.length) {
      const room = rooms[nextRoom++], [x, z] = viewpoints[room.id];
      setWalkLighting(samplePosition.set(x, eyeHeight, z), room);
      const key = walkLightKey();
      if (!prepared.has(key)) {
        // compileAsync submits the current lighting before yielding. Restore the user's view immediately.
        void prepareWalk(key);
        break;
      }
    }
    setWalkLighting(eye.position);
  }

  function scheduleRoomWarmup() {
    if (mode === 'plan' && warmTimer === undefined && nextRoom < rooms.length) {
      warmTimer = setTimeout(warmNextRoom, 150);
    }
  }

  const frame = createFrameRequest(time => {
    if (mode === 'orbit' || (mode === 'walk' && walkReady && prepared.get(lightKey) === 'ready')) movement.advance(time);
    if (building.advanceDoors(time, mode === 'walk' ? blocksDoorMotion : undefined)) {
      lighting.updateShadows();
      requestRender();
    }
    if (!needsRender || !mode || (mode !== 'plan' && (viewport.hidden || !size[0]))) return;
    const walking = mode !== 'orbit';
    if (walking && !finishesLoaded) return;
    needsRender = false;
    const position = walking ? eye.position : controls.target;
    if (lightingDirty || !position.equals(lastLightPosition)) {
      if (walking) {
        setWalkLighting(position);
        lightKey = walkLightKey();
      } else {
        lighting.setRoom();
        furniture.lightView(position);
      }
      lastLightPosition.copy(position);
      lightingDirty = false;
    }
    if (walking) {
      if (prepared.get(lightKey) !== 'ready') {
        if (enteringView) setWalkReady(false);
        if (!prepared.has(lightKey)) void prepareWalk(lightKey);
        return;
      }
      // Drawing once while the plan is open also uploads geometry and textures before entry.
      walkRenderer.render(eye);
      enteringView = false;
      setWalkReady(true);
      scheduleRoomWarmup();
    } else renderer.render(scene, orbit);
  });

  function requestRender() {
    if (!mode) return;
    needsRender = true;
    frame.request();
  }

  function syncFurniture() {
    if (appliedItems !== items) {
      if (furniture.update(items)) prepared = new Map();
      nextRoom = 0;
      walkRenderer.invalidate();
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

  function canStand(x, z) {
    return canStandAt(x, z, items, eyeHeight + .10, building.doorFootprints);
  }

  function blocksDoorMotion(footprint) {
    return doorBlocksWalker(footprint, eye.position.x, eye.position.z);
  }

  function jump(id) {
    const [x, z, angle, tilt = 0] = startViewpoint(id, items);
    const room = rooms.find((candidate) => candidate.id === id);
    const offsets = [0, .2, -.2, .4, -.4, .6, -.6, .8, -.8, 1, -1, 1.4, -1.4, 1.8, -1.8];
    for (const dz of offsets) {
      for (const dx of offsets) {
        if (pointInBoundary(x + dx, z + dz, room.boundary) && canStand(x + dx, z + dz)) {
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
      if (canStand(x + deltaX, z)) eye.position.x += deltaX;
      if (canStand(eye.position.x, z + deltaZ)) eye.position.z += deltaZ;
    }
    if (eye.position.x !== startX || eye.position.z !== startZ) requestRender();
  }

  function startLook(event) {
    if (!event.isPrimary || event.button !== 0) return;
    tapStart = event;
    viewport.focus({ preventScroll: true });
    if (mode !== 'walk') return;
    pointer = [event.clientX, event.clientY, event.pointerId];
    viewport.setPointerCapture(event.pointerId);
  }

  function look(event) {
    if (tapStart?.pointerId === event.pointerId) {
      if (Math.hypot(event.clientX - tapStart.clientX, event.clientY - tapStart.clientY) <= 6) return;
      tapStart = undefined;
    }
    if (mode !== 'walk' || pointer?.[2] !== event.pointerId) return;
    yaw += (event.clientX - pointer[0]) * .0044;
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - pointer[1]) * .0044, -1.38, 1.38);
    pointer = [event.clientX, event.clientY, event.pointerId];
    orient();
  }

  function toggleDoorAt(x, y) {
    if (mode === 'walk' && !walkReady) return false;
    const camera = mode === 'walk' ? eye : orbit;
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    doorRay.setFromCamera(pickPoint.set(x, y), camera);
    doorRay.far = mode === 'walk' ? 2.5 : Infinity;
    const meshes = [];
    scene.traverseVisible(object => { if (object.isMesh) meshes.push(object); });
    const [hit] = doorRay.intersectObjects(meshes, false);
    if (!hit || !building.toggleDoor(hit.object)) return false;
    requestRender();
    return true;
  }

  function endLook(event) {
    if (pointer?.[2] === event.pointerId) pointer = undefined;
    if (tapStart?.pointerId !== event.pointerId) return;
    const tap = tapStart;
    tapStart = undefined;
    if (mode === 'plan' || event.type !== 'pointerup' ||
      Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) > 6) return;
    const bounds = viewport.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    const y = 1 - (event.clientY - bounds.top) / bounds.height * 2;
    if (Math.abs(x) > 1 || Math.abs(y) > 1 || toggleDoorAt(x, y) || mode !== 'orbit') return;
    floorRay.setFromCamera(pickPoint.set(x, y), orbit);
    const hit = floorRay.ray.intersectPlane(floorPlane, new THREE.Vector3());
    const picked = hit && rooms.find(space => pointInBoundary(hit.x, hit.z, space.boundary));
    if (picked) onPickRoom(picked.id);
  }

  function openOrCloseDoor(event) {
    if (mode !== 'walk' || (event.key.toLowerCase() !== 'e' && event.code !== 'KeyE') ||
      event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) toggleDoorAt(0, 0);
  }
  const movement = attachViewportMovement(viewport, () => mode, (side, forward, seconds) => {
    if (mode === 'walk') step(side, forward, seconds * 1.85);
    else panOrbit(controls, side, forward, seconds);
  }, frame.request);
  const handlers = { pointerdown: startLook, pointermove: look, pointerup: endLook, pointercancel: endLook,
    lostpointercapture: endLook, keydown: openOrCloseDoor };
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
      const changedModel = !mode || (nextMode === 'orbit') !== (mode === 'orbit');
      mode = nextMode;
      tapStart = pointer = undefined;
      roomId = id;
      controls.enabled = mode === 'orbit';
      movement.stop();
      const walking = mode !== 'orbit';
      enteringView = walking;
      lightingDirty = true;
      if (changedModel) {
        building.setHeight(walking, { indoors: walking });
        walkRenderer.invalidate();
        lighting.updateShadows();
        syncFurniture();
      }
      if (walking && !jump(roomId) && changedMode) {
        const alternative = rooms.find(({ id }) => id !== roomId && canStand(...viewpoints[id].slice(0, 2)));
        if (alternative) {
          jump(alternative.id);
          onWalkStatus(`요청한 공간이 가구로 막혀 ${roomName(alternative)}에서 시작했어요.`);
        } else {
          const [x, z, angle, tilt = 0] = startViewpoint(roomId, items);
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
      if (!mode || (mode !== 'orbit' && !changed)) return;
      syncFurniture();
      if (mode === 'walk' && !canStand(eye.position.x, eye.position.z)) jump(roomId);
      requestRender();
    },
    setEye(height, angle) {
      eyeHeight = height / 100;
      eye.fov = angle;
      eye.updateProjectionMatrix();
      if (mode !== 'walk') return;
      if (!canStand(eye.position.x, eye.position.z) && jump(roomId)) return;
      orient();
    },
    setDaylightBrightness(percent) {
      lighting.setDaylightBrightness(percent / 100);
      requestRender();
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
      disposed = true;
      clearTimeout(warmTimer);
      observer.disconnect();
      movement.dispose();
      frame.cancel();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      for (const [event, handler] of Object.entries(handlers)) viewport.removeEventListener(event, handler);
      walkRenderer.dispose();
      furniture.dispose();
      building.dispose();
      lighting.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
