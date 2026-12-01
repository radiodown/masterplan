import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { facadeOpenings, interiorCeilingHeight } from './floorPlan84b.js';

function indoorDaylight(scene) {
  const outside = document.createElement('canvas');
  outside.width = 128; outside.height = 256;
  const ctx = outside.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, color] of [[0, '#8fb1d1'], [.39, '#cedeeb'], [.50, '#faf5ec'], [.58, '#d4d7d0'], [1, '#b6beb6']]) sky.addColorStop(stop, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, outside.width, outside.height);
  const horizon = new THREE.CanvasTexture(outside);
  horizon.colorSpace = THREE.SRGBColorSpace;
  horizon.mapping = THREE.EquirectangularReflectionMapping;
  const backdrop = scene.background;
  const ids = ['bedroom-3', 'bedroom-2', 'utility', 'kitchen', 'living', 'living', 'balcony'];
  const apertures = facadeOpenings.filter(([, , , kind]) => kind !== 'louver').map(([rect, sill, upper], i) => {
    const [left, back, right, front] = rect;
    const alongX = right - left > front - back;
    const height = Math.min(upper, interiorCeilingHeight) - sill;
    const light = new THREE.RectAreaLight(0xedf5ff, 2.5, alongX ? right - left : front - back, height);
    const x = alongX ? (left + right) / 2 : left, z = alongX ? back : (back + front) / 2;
    light.position.set(x, sill + height / 2, z);
    light.lookAt(x - (alongX ? 0 : 1), light.position.y, z - (alongX ? 1 : 0));
    light.visible = false;
    scene.add(light);
    return { room: ids[i], light };
  });
  function ceilingPanel(width, depth, x, z) {
    const light = new THREE.RectAreaLight(0xfff6e6, 2.2, width, depth);
    light.rotation.x = -Math.PI / 2;
    light.position.set(x, interiorCeilingHeight - .045, z);
    light.visible = false;
    scene.add(light);
    return light;
  }
  const livingLight = ceilingPanel(1.45, .44, 6.175, 12.8);
  const kitchenLight = ceilingPanel(1.6, .19, 7.2, 9.12);
  const roomLight = ceilingPanel(.55, .55, 0, 0);
  let current;
  function setRoom(room) {
    if (current === room) return;
    current = room;
    scene.background = room ? horizon : backdrop;
    const openPlan = room?.id === 'living' || room?.id === 'kitchen';
    for (const aperture of apertures) {
      aperture.light.visible = aperture.room === room?.id || (openPlan && ['living', 'kitchen'].includes(aperture.room));
    }
    livingLight.visible = kitchenLight.visible = openPlan;
    roomLight.visible = Boolean(room && !openPlan && room.surface !== 'bath');
    if (roomLight.visible) {
      const bounds = new THREE.Box2().setFromPoints(room.boundary.map(([x, z]) => new THREE.Vector2(x, z)));
      const center = bounds.getCenter(new THREE.Vector2());
      roomLight.position.set(center.x, interiorCeilingHeight - .045, center.y);
    }
  }
  return { setRoom, dispose() { horizon.dispose(); } };
}

export function lightInterior(scene, renderer, { walkthrough = false } = {}) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const reflections = generator.fromScene(studio, .02, .1, 60, { size: 64 });
  studio.dispose();
  generator.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = .28;

  const sky = new THREE.HemisphereLight(0xfffcf6, 0xe1d9cb, 1.10);
  const sun = new THREE.DirectionalLight(0xfff2df, 2.15);
  sun.position.set(15, 11.5, 22);
  sun.target.position.set(4.7, .4, 7.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 9.5, bottom: -9.5, near: 1, far: 39 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.00012;
  sun.shadow.radius = 2.6;
  scene.add(sky, sun, sun.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ color: 0x4d4840, opacity: .16, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(5, -.222, 8);
  ground.receiveShadow = true;
  scene.add(ground);
  const indoors = walkthrough ? indoorDaylight(scene) : undefined;

  function updateShadows() { renderer.shadowMap.needsUpdate = true; }
  updateShadows();
  return { updateShadows, setRoom: indoors?.setRoom, setPlanView(plan) {
    ground.visible = !plan;
    sun.shadow.intensity = plan ? .20 : 1;
  }, dispose() {
    indoors?.dispose();
    reflections.dispose();
    sun.shadow.dispose();
    ground.geometry.dispose();
    ground.material.dispose();
  } };
}
