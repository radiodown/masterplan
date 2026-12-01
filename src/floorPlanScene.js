import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { balconyDoor, bathrooms, bathServiceBoundary, doorLeaf, doors, exampleRefrigerator, exclusiveAreaBoundary, facadeOpenings, floorSurfaceHeight, interiorCeilingHeight, interiorWalls, outline, perimeterWalls, refrigeratorCabinet, roomName, rooms, structure, unitInteriorBoundary } from './floorPlan84b.js';
import { makeBathroomFixtures } from './bathroomScene.js';
import { makeKitchen } from './kitchenScene.js';
import { attachViewportMovement, panOrbit } from './viewportMovement.js';
import { roomFinishes } from './finishSchedule84b.js';
import { makeInteriorFinishes, floorOcclusionUVs } from './interiorFinishes.js';
import { makeWallCladding } from './wallFinishes.js';
import { lightInterior } from './interiorLighting.js';
import { instanceBuildingMeshes } from './buildingInstances.js';
import { createFrameRequest } from './renderFrame.js';

const wallTop = 0x696860;
const planCenter = new THREE.Vector3(5.19, .42, 7.69);
const orbitCenter = new THREE.Vector3(4.32, .42, 8.14);

function material(color, options) {
  return new THREE.MeshStandardMaterial({ color, roughness: .79, ...options });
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

export function makeBuilding(model, {
  openFridgeBay = false, basicKitchen = new URLSearchParams(globalThis.location?.search).get('finish') === 'basic',
  anisotropy = 4, onFinishLoad = () => {},
} = {}) {
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const library = makeInteriorFinishes(anisotropy, onFinishLoad);
  const finishes = library.materials;
  const cladding = makeWallCladding(model, finishes);
  const top = material(wallTop);
  const wall = material(0xe5e2da);
  const partition = material(0xeae6df);
  const surfaces = {
    concrete: [wall, wall, top, wall, wall, wall],
    partition: [partition, partition, top, partition, partition, partition],
    shaft: material(0x646964),
    frame: material(0xe9ebe0, { roughness: .44 }),
    gasket: material(0x686c67, { roughness: .78 }),
    glass: material(0xdde7e6, { roughness: .12, transparent: true, opacity: .14, depthWrite: false }),
    door: finishes.trim, entryStone: finishes.entryStone, entrance: material(0x625e58),
    tallCabinet: finishes.cabinetPet, cabinetBacking: material(0xdedbd5),
    trim: material(0xb5b5af, { metalness: .48, roughness: .36 }),
  };
  const parts = [];
  const geometries = [];
  const ceiling = new THREE.Group();
  ceiling.visible = false;
  model.add(ceiling);

  function cover(boundary, height, surface, { overhead = false, origin = [0, 0] } = {}) {
    const shape = overhead ? new THREE.Shape(boundary.map(([x, z]) => new THREE.Vector2(x, z))) : floorShape(boundary);
    const geometry = new THREE.ShapeGeometry(shape).rotateX(overhead ? Math.PI / 2 : -Math.PI / 2);
    const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      if (surface === finishes.plank) uv.setXY(i, z, -x);
      else uv.setXY(i, x - origin[0], origin[1] - z);
    }
    if (surface.aoMap) floorOcclusionUVs(geometry);
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.y = height;
    mesh.receiveShadow = true;
    mesh.castShadow = overhead && surface === finishes.ceilingPaper;
    (overhead ? ceiling : model).add(mesh);
    geometries.push(geometry);
  }

  function block(rect, bottom, topHeight, finish, { rotation = 0, cut = true, fixtureWall } = {}) {
    const [x1, z1, x2, z2] = rect;
    const mesh = new THREE.Mesh(boxGeometry, surfaces[finish]);
    mesh.position.set((x1 + x2) / 2, (bottom + topHeight) / 2, (z1 + z2) / 2);
    mesh.scale.set(x2 - x1, topHeight - bottom, z2 - z1);
    mesh.rotation.y = rotation;
    mesh.castShadow = mesh.receiveShadow = finish !== 'glass';
    if (finish === 'concrete' || finish === 'partition') cladding.addWall(rect, bottom, topHeight);
    model.add(mesh);
    if (cut) parts.push({ mesh, bottom, topHeight, fixtureWall });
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
      for (const [a, b] of [[start + .045, start + .051], [middle - .029, middle + .029], [end - .051, end - .045]]) {
        windowPart(profile(a, b, .036), bottom + .045, head - .045, 'gasket');
      }
      for (const y of [bottom + .045, head - .051]) windowPart(profile(start + .045, end - .045, .036), y, y + .006, 'gasket');
      const inside = alongX ? z1 : x1;
      const reveal = (a, b, lip = 0) => alongX
        ? [a, inside - lip, b, axis - .038] : [inside - lip, a, axis - .038, b];
      windowPart(reveal(start, end, .015), bottom, bottom + .014, 'frame');
      windowPart(reveal(start, end), head - .014, head, 'frame');
      windowPart(reveal(start, start + .012), bottom + .014, head - .014, 'frame');
      windowPart(reveal(end - .012, end), bottom + .014, head - .014, 'frame');
    }
  }

  function addDoor(door) {
    const { rect, entrance, bathroom } = door;
    const [x1, z1, x2, z2] = rect;
    const { alongX, frameWidth, x, z, openAngle: angle, width, depth } = doorLeaf(door);
    const bath = bathrooms[bathroom];
    const upper = bath ? 2.2 : entrance ? 2.18 : 2.1;
    const finish = entrance ? 'entrance' : 'door';
    opening(rect, 0, upper, entrance ? 'concrete' : 'partition');
    block(alongX ? [x1, z1, x1 + frameWidth, z2] : [x1, z1, x2, z1 + frameWidth], 0, upper, finish);
    block(alongX ? [x2 - frameWidth, z1, x2, z2] : [x1, z2 - frameWidth, x2, z2], 0, upper, finish);
    const cx = x + Math.cos(angle) * width / 2;
    const cz = z + Math.sin(angle) * width / 2;
    block([cx - width / 2, cz - depth / 2, cx + width / 2, cz + depth / 2], .025, upper - .04, finish, { rotation: -angle });
    if (bath) {
      const latch = x + Math.cos(angle) * (width - .12);
      const tip = latch - Math.cos(angle) * .145;
      block([latch - .017, cz - .064, latch + .017, cz - .021], .975, 1.005, 'trim');
      block([Math.min(latch, tip) - .009, cz - .07, Math.max(latch, tip) + .009, cz - .052], .979, 1, 'trim');
    }
  }

  const slabGeometry = new THREE.ExtrudeGeometry(floorShape(outline), { depth: structure.slab, bevelEnabled: false });
  slabGeometry.rotateX(-Math.PI / 2);
  const slabMaterial = material(0xa9a69c);
  const slab = new THREE.Mesh(slabGeometry, slabMaterial);
  slab.position.y = -structure.slab;
  model.add(slab);

  const bathFixtures = makeBathroomFixtures(boxGeometry, finishes);
  cover(unitInteriorBoundary, floorSurfaceHeight(), finishes.plank);
  cover(outline, interiorCeilingHeight, finishes.ceilingPaper, { overhead: true });
  for (const room of rooms) {
    if (!room.surface) continue;
    const { floor } = roomFinishes(room);
    const bath = bathrooms[room.id];
    cover(room.boundary, floorSurfaceHeight(room), finishes[floor], { origin: bath ? [bath.oppositeX, bath.backZ] : room.boundary[0] });
    if (room.surface === 'utility') cover(room.boundary, interiorCeilingHeight - .002, finishes.balconyPaint, { overhead: true });
  }
  cover(bathServiceBoundary, .012, surfaces.shaft);
  block([1.62, 5.255, 1.972, 6.365], -.012, .015, 'entryStone');
  for (const rect of perimeterWalls) block(rect, 0, interiorCeilingHeight, 'concrete');
  for (const rect of interiorWalls) {
    const fixtureWall = Object.keys(bathrooms).find(id => {
      const bath = bathrooms[id];
      const edge = bath.plumbingX < bath.oppositeX ? rect[2] : rect[0];
      return (edge === bath.plumbingX || edge === bath.wetWallX) && rect[1] >= bath.backZ && rect[3] <= bath.entryZ;
    });
    block(rect, 0, interiorCeilingHeight, 'partition', { fixtureWall });
  }
  for (const [rect, sill, upper, kind] of facadeOpenings) {
    opening(rect, sill, upper);
    glazing(rect, sill, upper, kind);
  }
  for (const door of doors) addDoor(door);
  opening(balconyDoor, .025, 2.13, 'partition');
  glazing(balconyDoor, .025, 2.13);
  cladding.build();

  const { endPanels, storage, backPanel, opening: fridgeOpening, openingHeight, height: cabinetHeight } = refrigeratorCabinet;
  const fullCabinet = { cut: false };
  for (const rect of endPanels) block(rect, .02, cabinetHeight, 'tallCabinet', fullCabinet);
  block(backPanel, .02, openingHeight, 'cabinetBacking', fullCabinet);
  const [bayLeft, , bayRight, bayFront] = fridgeOpening;
  const doorWidth = (bayRight - bayLeft) / 3;
  block([bayLeft, backPanel[1], bayRight, bayFront - .020], openingHeight, cabinetHeight, 'tallCabinet', fullCabinet);
  block([bayLeft, bayFront - .020, bayRight, bayFront], openingHeight, openingHeight + .012, 'tallCabinet', fullCabinet);
  for (let i = 0; i < 3; i++) {
    block([bayLeft + doorWidth * i + .002, bayFront - .020, bayLeft + doorWidth * (i + 1) - .002, bayFront],
      openingHeight + .015, cabinetHeight, 'tallCabinet', fullCabinet);
  }
  const [left, back, right, front] = storage;
  block([left, back, right, front - .018], .02, cabinetHeight, 'tallCabinet', fullCabinet);
  const middle = (left + right) / 2;
  for (const [x1, x2] of [[left + .004, middle - .003], [middle + .003, right - .004]]) {
    block([x1, front - .018, x2, front], .048, cabinetHeight - .008, 'tallCabinet', fullCabinet);
  }
  if (!openFridgeBay) {
    const { x, z, width, depth, height } = exampleRefrigerator;
    const leftEdge = x - width / 2, rightEdge = x + width / 2;
    const frontEdge = z + depth / 2, doorBack = frontEdge - .06;
    block([leftEdge, z - depth / 2, rightEdge, doorBack], .02, height + .02, 'frame', fullCabinet);
    for (const [x1, x2] of [[leftEdge + .004, x - .003], [x + .003, rightEdge - .004]]) {
      block([x1, doorBack, x2, frontEdge], .03, .02 + height * .42, 'trim', fullCabinet);
      block([x1, doorBack, x2, frontEdge], .026 + height * .42, .02 + height, 'trim', fullCabinet);
    }
  }

  const kitchen = makeKitchen(boxGeometry, basicKitchen
    ? { ...finishes, upperCabinet: finishes.cabinetPet, worktop: finishes.basicWorktop }
    : finishes);
  model.add(bathFixtures.group, kitchen.group);

  // 13쪽 기본 거실등은 두 장, 침실등은 한 장의 확산판입니다.
  const lampFrame = material(0xe7e5df, { roughness: .44 });
  const diffuser = new THREE.MeshBasicMaterial({ color: 0xfffaf1, toneMapped: false });
  const downlight = new THREE.CylinderGeometry(.084, .084, .013, 32);
  geometries.push(downlight);
  for (const [x, z, width, depth] of [[5.78, 12.80, .68, .44], [6.57, 12.80, .68, .44],
    [1.93, 12.10, .55, .55], [6.53, 4.74, .55, .55], [5.96, 1.70, .55, .55]]) {
    for (const [surface, inset, drop] of [[lampFrame, 0, .028], [diffuser, .025, .033]]) {
      const panel = new THREE.Mesh(boxGeometry, surface);
      panel.scale.set(width - inset, drop, depth - inset);
      panel.position.set(x, interiorCeilingHeight - drop / 2, z);
      ceiling.add(panel);
    }
  }
  for (const [x, z] of [[4.47, 4.5], [4.47, 6.6], [4.47, 8.15], [6.05, 9.12], [8.05, 9.12], [9.48, 9.12]]) {
    const spot = new THREE.Mesh(downlight, diffuser);
    spot.position.set(x, interiorCeilingHeight - .009, z);
    ceiling.add(spot);
  }

  const bathroomBounds = bathFixtures.group.children.map(room => new THREE.Box3().setFromObject(room));
  const instances = instanceBuildingMeshes(model, new Set(parts.map(part => part.mesh)));
  return {
    bathroomBounds,
    setWalkPosition: bathFixtures.setWalkPosition,
    setHeight(full, { indoors = false, focus, planView = false } = {}) {
      ceiling.visible = indoors;
      kitchen.uppers.visible = !planView || full;
      cladding.setHeight(full);
      bathFixtures.setView(full, indoors, focus);
      for (const { mesh, bottom, topHeight, fixtureWall } of parts) {
        const limit = full || (focus && fixtureWall === focus) ? interiorCeilingHeight : structure.cutHeight;
        const visibleTop = Math.min(topHeight, limit);
        mesh.visible = visibleTop > bottom;
        if (mesh.visible) {
          mesh.scale.y = visibleTop - bottom;
          mesh.position.y = (bottom + visibleTop) / 2;
        }
      }
      instances.updateHeight();
    },
    dispose() {
      instances.dispose();
      kitchen.dispose();
      bathFixtures.dispose();
      cladding.dispose();
      boxGeometry.dispose();
      slabGeometry.dispose();
      for (const geometry of geometries) geometry.dispose();
      const materials = new Set([...Object.values(surfaces).flat(), slabMaterial, lampFrame, diffuser]);
      for (const finish of Object.values(finishes)) materials.delete(finish);
      for (const surface of materials) surface.dispose();
      library.dispose();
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
  const lighting = lightInterior(scene, renderer);
  const building = makeBuilding(model, { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), onFinishLoad: requestRender });
  const areaReview = makeAreaReview();
  scene.add(areaReview.group);
  const roomNames = new Map(rooms.map((room) => [room.id, roomName(room)]));
  const highlight = new THREE.MeshBasicMaterial({ color: 0x36ad7d, opacity: .16, transparent: true, depthWrite: false });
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
  let width = 0;
  let height = 0;
  let mode = 'orbit';
  let focusedBathroom;
  let fullHeight = false;
  let selectedSurface;
  let pointerStart;
  let hoverPointer;
  let rulerEnabled = false;
  let rulerStart;
  let rulerEnd;
  const pickable = [];
  let needsRender = false;
  const frame = createFrameRequest(time => {
    movement.advance(time);
    if (needsRender) {
      needsRender = false;
      renderer.render(scene, camera);
      positionRuler();
    }
    updateHoverLabel();
  });

  function requestRender() {
    needsRender = true;
    frame.request();
  }

  function resize(fitBathroom = false) {
    const nextWidth = Math.max(viewport.clientWidth, 1), nextHeight = Math.max(viewport.clientHeight, 1);
    if (width !== nextWidth || height !== nextHeight) renderer.setSize(nextWidth, nextHeight, false);
    width = nextWidth;
    height = nextHeight;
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
    requestRender();
  }

  function updateWalls() {
    building.setHeight(fullHeight, { focus: mode === 'orbit' ? focusedBathroom : undefined, planView: mode === 'plan' });
    pickable.length = 0;
    model.traverseVisible(part => { if (part.isMesh) pickable.push(part); });
    lighting.updateShadows();
  }

  function setView(nextMode, bathroomId) {
    movement.stop();
    mode = nextMode;
    focusedBathroom = bathroomId;
    const plan = mode === 'plan';
    updateWalls();
    lighting.setPlanView(plan);
    areaReview.setPlanView(plan);
    const bath = bathrooms[bathroomId];
    highlight.opacity = bath ? .04 : .16;
    const offset = plan ? new THREE.Vector3(0, 23, .027) : new THREE.Vector3(11.5, 17, 18);
    if (bath) {
      controls.target.set((bath.plumbingX + bath.oppositeX) / 2, .45, (bath.backZ + bath.entryZ) / 2);
      if (!plan) {
        controls.target.y = .89;
        offset.set(Math.sign(bath.oppositeX - bath.plumbingX) * 10, 15, 2.5);
      }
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
    requestRender();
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
    else requestRender();
  }

  function setPickRay(x, y, pickWidth, pickHeight) {
    if (x < 0 || y < 0 || x >= pickWidth || y >= pickHeight) return false;
    if (needsRender) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
    }
    pointer.set(x * 2 / pickWidth - 1, 1 - y * 2 / pickHeight);
    raycaster.setFromCamera(pointer, camera);
    return true;
  }

  function hitModel() {
    return raycaster.intersectObjects(pickable, false)[0];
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
    if (pointerStart) viewport.focus({ preventScroll: true });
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
    frame.request();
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

  const movement = attachViewportMovement(viewport, () => mode,
    (side, forward, seconds) => panOrbit(controls, side, forward, seconds), frame.request);
  setView('orbit');
  controls.addEventListener('change', requestRender);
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
    setFullHeight(full) { fullHeight = full; updateWalls(); requestRender(); },
    setAreaReview(visible) { areaReview.group.visible = visible; requestRender(); },
    dispose() {
      observer.disconnect();
      movement.dispose();
      frame.cancel();
      controls.removeEventListener('change', requestRender);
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
      lighting.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
