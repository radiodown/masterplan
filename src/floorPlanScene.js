import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { balconyDoor, bathrooms, bathServiceBoundary, doors, exclusiveAreaBoundary, facadeOpenings, interiorCeilingHeight, interiorWalls, kitchenWorktop, outline, perimeterWalls, refrigeratorCabinet, roomName, rooms, structure, unitInteriorBoundary } from './floorPlan84b.js';
import { bathroomTileTexture, makeBathroomFixtures } from './bathroomScene.js';

const wallTop = 0x53655e;
const planCenter = new THREE.Vector3(5.19, .42, 7.69);
const orbitCenter = new THREE.Vector3(4.32, .42, 8.14);

function material(color, options) {
  return new THREE.MeshLambertMaterial({ color, ...options });
}

function floorShape(boundary) {
  return new THREE.Shape(boundary.map(([x, z]) => new THREE.Vector2(x, -z)));
}

function makeAreaReview() {
  const group = new THREE.Group();
  const { interior, balconies, service } = exclusiveAreaBoundary;
  const materials = [];
  group.visible = false;

  function addRegion(shape, boundary, color, opacity) {
    const fill = new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false });
    const stroke = new THREE.LineBasicMaterial({ color, depthWrite: false, transparent: true });
    materials.push(fill, stroke);

    const surface = new THREE.Mesh(new THREE.ShapeGeometry(shape), fill);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = .035;
    surface.renderOrder = 2;
    group.add(surface);

    const points = boundary.map(([x, z]) => new THREE.Vector3(x, .037, z));
    const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), stroke);
    edge.renderOrder = 3;
    group.add(edge);
  }

  const innerShape = floorShape(interior);
  innerShape.holes.push(new THREE.Path(service.map(([x, z]) => new THREE.Vector2(x, -z))));
  addRegion(innerShape, interior, 0x2863a9, .22);
  for (const boundary of balconies) addRegion(floorShape(boundary), boundary, 0xb76b15, .55);
  addRegion(floorShape(service), service, 0xad374c, .55);

  return {
    group,
    setPlanView(plan) { for (const surface of materials) surface.depthTest = !plan; },
    dispose() {
      for (const part of group.children) part.geometry.dispose();
      for (const surface of materials) surface.dispose();
    },
  };
}

function woodFinish() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  const tones = ['#e6d5bb', '#dfcbb0', '#e8d9c1', '#e2cfb3', '#e5d3b9'];
  for (let row = 0; row < 24; row++) {
    const top = row * 512 / 24;
    context.fillStyle = tones[row % tones.length];
    context.fillRect(0, top, 512, 512 / 24 + 1);
    context.fillStyle = '#bba88d';
    context.fillRect(0, top, 512, 1);
    const joint = (row * 67 + 34) % 256;
    context.fillRect(joint, top, 1, 512 / 24);
    context.fillRect(joint + 256, top, 1, 512 / 24);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 3.6, 1 / 3.6);
  texture.anisotropy = 4;
  return texture;
}

function makeBuilding(model) {
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const texture = woodFinish();
  const tileTexture = bathroomTileTexture();
  const top = material(wallTop);
  const wall = material(0xf2f0e8);
  const partition = material(0xf9f5eb);
  const surfaces = {
    concrete: [wall, wall, top, wall, wall, wall],
    partition: [partition, partition, top, partition, partition, partition],
    entry: material(0xafb8ae), bath: material(0xffffff, { map: tileTexture }), utility: material(0xced3ca), shaft: material(0x626e72),
    frame: material(0x547078), glass: material(0x82bfc9, { transparent: true, opacity: .5, depthWrite: false }),
    door: material(0xc19d74), entrance: material(0x526861),
    cabinetry: material(0x8ea393), worktop: material(0xf3eee1),
    trim: material(0xb2b8b1), counterInset: material(0x728e8f),
  };
  const parts = [];
  const floorGeometries = [];

  function coverFloor(boundary, height, surface, bathroom) {
    const geometry = new THREE.ShapeGeometry(floorShape(boundary));
    if (bathroom) {
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) - bathroom.oppositeX) / .3, (uv.getY(i) + bathroom.backZ) / .3);
      }
    }
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = height;
    model.add(mesh);
    floorGeometries.push(geometry);
  }

  function block(rect, bottom, topHeight, finish, { rotation = 0, cut = true } = {}) {
    const [x1, z1, x2, z2] = rect;
    const mesh = new THREE.Mesh(boxGeometry, surfaces[finish]);
    mesh.position.set((x1 + x2) / 2, (bottom + topHeight) / 2, (z1 + z2) / 2);
    mesh.scale.set(x2 - x1, topHeight - bottom, z2 - z1);
    mesh.rotation.y = rotation;
    model.add(mesh);
    if (cut) parts.push({ mesh, bottom, topHeight });
  }

  function opening(rect, bottom, upper, finish = 'concrete') {
    if (bottom > .02) block(rect, 0, bottom, finish);
    if (upper < interiorCeilingHeight) block(rect, upper, interiorCeilingHeight, finish);
  }

  function glazing(rect, bottom, upper, kind) {
    const [x1, z1, x2, z2] = rect;
    const alongX = x2 - x1 > z2 - z1;
    const start = alongX ? x1 : z1;
    const end = alongX ? x2 : z2;
    const axis = alongX ? (z1 + z2) / 2 : (x1 + x2) / 2;
    const head = Math.min(upper, interiorCeilingHeight);
    const profile = (a, b, depth) => alongX
      ? [a, axis - depth / 2, b, axis + depth / 2]
      : [axis - depth / 2, a, axis + depth / 2, b];
    // 절개 보기의 창호도 실내 천장선까지 보여 줍니다.
    const windowPart = (rect, from, to, finish) => block(rect, from, to, finish, { cut: false });

    windowPart(profile(start, end, .085), bottom, bottom + .045, 'frame');
    windowPart(profile(start, end, .085), head - .045, head, 'frame');
    windowPart(profile(start, start + .045, .085), bottom, head, 'frame');
    windowPart(profile(end - .045, end, .085), bottom, head, 'frame');
    if (kind === 'louver') {
      for (let y = bottom + .12; y < head - .05; y += .13) {
        windowPart(profile(start + .045, end - .045, .07), y, y + .032, 'frame');
      }
    } else {
      const middle = (start + end) / 2;
      windowPart(profile(middle - .023, middle + .023, .085), bottom, head, 'frame');
      windowPart(profile(start + .045, end - .045, .02), bottom + .045, head - .045, 'glass');
    }
  }

  function addDoor({ rect, hinge, swing, entrance, bathroom }) {
    const [x1, z1, x2, z2] = rect;
    const alongX = x2 - x1 > z2 - z1;
    const length = alongX ? x2 - x1 : z2 - z1;
    const bath = bathrooms[bathroom];
    const upper = bath ? 2.2 : entrance ? 2.18 : 2.1;
    const finish = entrance ? 'entrance' : 'door';
    const frameWidth = .032;
    opening(rect, 0, upper, entrance ? 'concrete' : 'partition');
    block(alongX ? [x1, z1, x1 + frameWidth, z2] : [x1, z1, x2, z1 + frameWidth], 0, upper, finish);
    block(alongX ? [x2 - frameWidth, z1, x2, z2] : [x1, z2 - frameWidth, x2, z2], 0, upper, finish);
    const sign = hinge === 'start' ? 1 : -1;
    const jamb = alongX ? (z1 + z2) / 2 : (x1 + x2) / 2;
    const hingeAt = sign === 1 ? (alongX ? x1 : z1) + frameWidth : (alongX ? x2 : z2) - frameWidth;
    const x = bath?.oppositeX ?? (alongX ? hingeAt : jamb);
    const z = bath ? bath.entryZ - .049 : (alongX ? jamb : hingeAt);
    const angle = (alongX ? 0 : Math.PI / 2) + (sign === 1 ? 0 : Math.PI) + swing * (bath ? Math.PI / 2 : 1.09);
    const width = length - frameWidth * 2;
    const cx = x + Math.cos(angle) * width / 2;
    const cz = z + Math.sin(angle) * width / 2;
    block([cx - width / 2, cz - .021, cx + width / 2, cz + .021], .025, upper - .04, finish, { rotation: -angle });
    if (bath) {
      const latch = x + Math.cos(angle) * (width - .12);
      const tip = latch - Math.cos(angle) * .145;
      block([latch - .017, cz - .064, latch + .017, cz - .021], .975, 1.005, 'trim');
      block([Math.min(latch, tip) - .009, cz - .07, Math.max(latch, tip) + .009, cz - .052], .979, 1, 'trim');
    }
  }

  const slabGeometry = new THREE.ExtrudeGeometry(floorShape(outline), { depth: structure.slab, bevelEnabled: false });
  slabGeometry.rotateX(-Math.PI / 2);
  const slabMaterial = material(0xa1aca2);
  const woodMaterial = material(0xffffff, { map: texture });
  const slab = new THREE.Mesh(slabGeometry, slabMaterial);
  slab.position.y = -structure.slab;
  model.add(slab);

  coverFloor(unitInteriorBoundary, .006, woodMaterial);
  for (const { id, boundary, surface } of rooms) {
    if (surface) coverFloor(boundary, .015, surfaces[surface], bathrooms[id]);
  }
  coverFloor(bathServiceBoundary, .012, surfaces.shaft);
  block([1.62, 5.255, 1.972, 6.365], -.012, .015, 'entry');
  for (const rect of perimeterWalls) block(rect, 0, interiorCeilingHeight, 'concrete');
  for (const rect of interiorWalls) block(rect, 0, interiorCeilingHeight, 'partition');
  for (const [rect, sill, upper, kind] of facadeOpenings) {
    opening(rect, sill, upper);
    glazing(rect, sill, upper, kind);
  }
  for (const door of doors) addDoor(door);
  opening(balconyDoor, .025, 2.13, 'partition');
  glazing(balconyDoor, .025, 2.13);

  for (const rect of refrigeratorCabinet.endPanels) block(rect, .02, refrigeratorCabinet.height, 'worktop');
  for (const rect of refrigeratorCabinet.sideBays) block(rect, .02, refrigeratorCabinet.height, 'cabinetry');
  block(refrigeratorCabinet.centerBay, .02, refrigeratorCabinet.height, 'trim');

  for (const rect of kitchenWorktop.sections) {
    block(rect, .02, .87, 'cabinetry');
    block(rect, .87, .91, 'worktop');
  }
  block(kitchenWorktop.sink, .907, .918, 'counterInset');
  block(kitchenWorktop.cooktop, .907, .918, 'trim');
  const bathFixtures = makeBathroomFixtures(boxGeometry);
  model.add(bathFixtures.group);

  return {
    bathroomBounds: bathFixtures.group.children.map(room => new THREE.Box3().setFromObject(room)),
    setHeight(full) {
      const height = full ? interiorCeilingHeight : structure.cutHeight;
      for (const { mesh, bottom, topHeight } of parts) {
        const visibleTop = Math.min(topHeight, height);
        mesh.visible = visibleTop > bottom;
        if (mesh.visible) {
          mesh.scale.y = visibleTop - bottom;
          mesh.position.y = (bottom + visibleTop) / 2;
        }
      }
    },
    dispose() {
      bathFixtures.dispose();
      boxGeometry.dispose();
      slabGeometry.dispose();
      for (const geometry of floorGeometries) geometry.dispose();
      texture.dispose();
      tileTexture.dispose();
      const materials = new Set([...Object.values(surfaces).flat(), slabMaterial, woodMaterial]);
      for (const surface of materials) surface.dispose();
    },
  };
}

export function mountFloorPlan(viewport, roomLabel, rulerOverlay, { onPickRoom, onMeasure }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewport.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  const controls = new OrbitControls(camera, viewport);
  controls.minPolarAngle = .001;
  controls.maxPolarAngle = 1.33;
  controls.minZoom = .66;
  controls.maxZoom = 9;
  controls.rotateSpeed = .7;
  const model = new THREE.Group();
  scene.add(model);
  const building = makeBuilding(model);
  const areaReview = makeAreaReview();
  scene.add(areaReview.group);
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0x9eaeb8, 2));
  const sunlight = new THREE.DirectionalLight(0xfff1d9, 1.35);
  sunlight.position.set(-8, 14, -6);
  scene.add(sunlight);
  const roomNames = new Map(rooms.map((room) => [room.id, roomName(room)]));
  const highlight = new THREE.MeshBasicMaterial({ color: 0x36ad7d, opacity: .5, transparent: true, depthWrite: false });
  const roomSurfaces = rooms.map(({ id, boundary }) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(floorShape(boundary)), highlight);
    mesh.name = id;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = .023;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const projected = new THREE.Vector3();
  let width = 1;
  let height = 1;
  let mode = 'orbit';
  let focusedBathroom;
  let selectedSurface;
  let pointerStart;
  let hoverPointer;
  let rulerEnabled = false;
  let rulerStart;
  let rulerEnd;

  function render() {
    renderer.render(scene, camera);
    updateHoverLabel();
    positionRuler();
  }

  function resize(fitBathroom = false) {
    width = Math.max(viewport.clientWidth, 1);
    height = Math.max(viewport.clientHeight, 1);
    const aspect = width / height;
    const halfHeight = mode === 'plan' ? Math.max(8.65, 6.1 / aspect) : Math.max(7.55, 8.65 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    if (fitBathroom) {
      const plan = mode === 'plan';
      camera.zoom = Math.min(controls.maxZoom, 2 * camera.right / (plan ? 2.4 : 3.2), 2 * halfHeight / (plan ? 3.1 : 3.6));
    }
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function setView(nextMode, bathroomId) {
    mode = nextMode;
    focusedBathroom = bathroomId;
    const plan = mode === 'plan';
    areaReview.setPlanView(plan);
    const bath = bathrooms[bathroomId];
    highlight.opacity = bath ? .05 : .5;
    const offset = plan ? new THREE.Vector3(0, 23, .027) : new THREE.Vector3(11.5, 17, 18);
    if (bath) {
      controls.target.set((bath.plumbingX + bath.oppositeX) / 2, .45, (bath.backZ + bath.entryZ) / 2);
      if (!plan) offset.set(Math.sign(bath.oppositeX - bath.plumbingX) * 5.4, 18, 3.0);
    } else {
      controls.target.copy(plan ? planCenter : orbitCenter);
    }
    camera.position.copy(controls.target).add(offset);
    camera.zoom = 1;
    controls.enableRotate = !plan;
    controls.mouseButtons.LEFT = plan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.touches.ONE = plan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.update();
    resize(Boolean(bath));
  }

  function zoom(factor) {
    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    render();
  }

  function move(horizontal, vertical) {
    if (mode === 'plan') {
      const change = new THREE.Vector3(horizontal * .55, 0, vertical * .55);
      controls.target.add(change);
      camera.position.add(change);
    } else {
      const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      orbit.theta += horizontal * .12;
      orbit.phi = THREE.MathUtils.clamp(orbit.phi + vertical * .09, controls.minPolarAngle, controls.maxPolarAngle);
      camera.position.setFromSpherical(orbit).add(controls.target);
    }
    controls.update();
  }

  function highlightRoom(id) {
    if (selectedSurface) selectedSurface.visible = false;
    selectedSurface = roomSurfaces.find((surface) => surface.name === id);
    if (selectedSurface) selectedSurface.visible = true;
    if (focusedBathroom && focusedBathroom !== id) setView(mode, bathrooms[id] ? id : undefined);
    else render();
  }

  function setPickRay(x, y, pickWidth, pickHeight) {
    if (x < 0 || y < 0 || x >= pickWidth || y >= pickHeight) return false;
    pointer.set(x * 2 / pickWidth - 1, 1 - y * 2 / pickHeight);
    raycaster.setFromCamera(pointer, camera);
    return true;
  }

  function hitModel() {
    const [hit] = raycaster.intersectObjects(model.children.filter(part => part.visible), true);
    return hit;
  }

  function roomAt(x, y, bounds) {
    if (!setPickRay(x, y, bounds.width, bounds.height)) return '';
    if (mode === 'orbit' && building.bathroomBounds.some(box => raycaster.ray.intersectsBox(box))) {
      const fixtureRoom = hitModel()?.object.userData.roomId;
      if (fixtureRoom) return fixtureRoom;
    }
    const [hit] = raycaster.intersectObjects(roomSurfaces, false);
    return hit?.object.name ?? '';
  }

  function projectPoint(point) {
    projected.copy(point).project(camera);
    return [(projected.x + 1) * width / 2, (1 - projected.y) * height / 2];
  }

  function positionRuler() {
    if (!rulerStart) return;
    const [startX, startY] = projectPoint(rulerStart);
    const style = rulerOverlay.style;
    style.setProperty('--start-x', `${startX}px`);
    style.setProperty('--start-y', `${startY}px`);
    if (!rulerEnd) return;

    const [endX, endY] = projectPoint(rulerEnd);
    const dx = endX - startX;
    const dy = endY - startY;
    style.setProperty('--end-x', `${endX}px`);
    style.setProperty('--end-y', `${endY}px`);
    style.setProperty('--line-length', `${Math.hypot(dx, dy)}px`);
    style.setProperty('--line-angle', `${Math.atan2(dy, dx)}rad`);
  }

  function pickRuler(x, y, pickWidth, pickHeight) {
    if (!setPickRay(x, y, pickWidth, pickHeight)) return;
    const hit = hitModel();
    if (!hit) return;

    if (!rulerStart || rulerEnd) {
      rulerStart = hit.point;
      rulerEnd = undefined;
      onMeasure({ distance: null });
    } else {
      const xDistance = Math.abs(hit.point.x - rulerStart.x);
      const zDistance = Math.abs(hit.point.z - rulerStart.z);
      const axis = xDistance >= zDistance ? 'x' : 'z';
      rulerEnd = rulerStart.clone();
      rulerEnd[axis] = hit.point[axis];
      onMeasure({ axis, distance: Math.max(xDistance, zDistance) });
    }
    positionRuler();
  }

  function clearRuler() {
    rulerStart = undefined;
    rulerEnd = undefined;
    onMeasure(null);
  }

  function setRulerEnabled(enabled) {
    rulerEnabled = enabled;
    cancelPointer();
    if (!enabled) clearRuler();
  }

  function updateHoverLabel() {
    if (!hoverPointer) return;
    const bounds = viewport.getBoundingClientRect();
    const x = hoverPointer[0] - bounds.left;
    const y = hoverPointer[1] - bounds.top;
    const name = roomNames.get(roomAt(x, y, bounds));
    roomLabel.hidden = !name;
    if (!name) return;

    if (roomLabel.textContent !== name) roomLabel.textContent = name;
    const labelHeight = roomLabel.offsetHeight;
    const left = Math.max(4, Math.min(x + 12, bounds.width - roomLabel.offsetWidth - 4));
    const top = y + 16 + labelHeight <= bounds.height ? y + 12 : Math.max(4, y - labelHeight - 8);
    roomLabel.style.transform = `translate(${left}px, ${top}px)`;
  }

  function clearHover() {
    hoverPointer = undefined;
    roomLabel.hidden = true;
  }

  function startPointer(event) {
    pointerStart = event.isPrimary && event.button === 0 ? [event.clientX, event.clientY] : undefined;
    clearHover();
  }

  function trackPointerTravel(event) {
    if (pointerStart && Math.hypot(event.clientX - pointerStart[0], event.clientY - pointerStart[1]) > 6) {
      pointerStart = undefined;
    }
  }

  function movePointer(event) {
    trackPointerTravel(event);
    if (rulerEnabled || event.pointerType === 'touch' || event.buttons) {
      clearHover();
      return;
    }
    hoverPointer = [event.clientX, event.clientY];
    updateHoverLabel();
  }

  function cancelPointer() {
    pointerStart = undefined;
    clearHover();
  }

  function pickPoint(event) {
    trackPointerTravel(event);
    if (!pointerStart) return;
    pointerStart = undefined;
    const bounds = viewport.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    if (rulerEnabled) pickRuler(x, y, bounds.width, bounds.height);
    else onPickRoom(roomAt(x, y, bounds));
  }

  building.setHeight(false);
  setView('orbit');
  controls.addEventListener('change', render);
  viewport.addEventListener('pointerdown', startPointer);
  viewport.addEventListener('pointermove', movePointer);
  viewport.addEventListener('pointerup', movePointer);
  viewport.addEventListener('pointerleave', clearHover);
  viewport.addEventListener('pointercancel', cancelPointer);
  viewport.addEventListener('click', pickPoint);
  const observer = new ResizeObserver(() => resize(Boolean(focusedBathroom)));
  observer.observe(viewport);

  return {
    setView(nextMode) { setView(nextMode, focusedBathroom); },
    resetView() { setView(mode); },
    focusBathroom(id) { if (bathrooms[id]) setView(mode, id); },
    zoom, move, highlightRoom,
    setRulerEnabled, clearRuler,
    pickRulerAtCenter() { if (rulerEnabled) pickRuler(width / 2, height / 2, width, height); },
    setFullHeight(full) { building.setHeight(full); render(); },
    setAreaReview(visible) { areaReview.group.visible = visible; render(); },
    dispose() {
      observer.disconnect();
      controls.removeEventListener('change', render);
      controls.dispose();
      viewport.removeEventListener('pointerdown', startPointer);
      viewport.removeEventListener('pointermove', movePointer);
      viewport.removeEventListener('pointerup', movePointer);
      viewport.removeEventListener('pointerleave', clearHover);
      viewport.removeEventListener('pointercancel', cancelPointer);
      viewport.removeEventListener('click', pickPoint);
      clearHover();
      for (const surface of roomSurfaces) surface.geometry.dispose();
      highlight.dispose();
      areaReview.dispose();
      building.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
