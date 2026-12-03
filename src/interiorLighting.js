import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { facadeOpenings, interiorCeilingHeight, powderVanity, storageLayouts } from './floorPlan84b.js';
import lighting84b from './interiorLighting84b.json' with { type: 'json' };

const { colors, ceilingPanels, corridorDownlights, kitchenDownlights } = lighting84b;

const inOpenPlan = id => id === 'living' || id === 'kitchen';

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
  const dayBackdrop = backdrop?.isColor ? backdrop.clone() : null;
  const nightBackdrop = new THREE.Color('#121620');
  const windowIntensity = 2.5;
  const ids = ['bedroom-3', 'bedroom-2', 'utility', 'kitchen', 'living', 'living', 'balcony'];
  const apertures = facadeOpenings.filter(([, , , kind]) => kind !== 'louver').map(([rect, sill, upper], i) => {
    const [left, back, right, front] = rect;
    const alongX = right - left > front - back;
    const height = Math.min(upper, interiorCeilingHeight) - sill;
    const light = new THREE.RectAreaLight(colors.daylight, windowIntensity, alongX ? right - left : front - back, height);
    const x = alongX ? (left + right) / 2 : left, z = alongX ? back : (back + front) / 2;
    light.position.set(x, sill + height / 2, z);
    light.lookAt(x - (alongX ? 0 : 1), light.position.y, z - (alongX ? 1 : 0));
    light.visible = false;
    scene.add(light);
    return { room: ids[i], light };
  });
  function ceilingPanel(width, depth, x, z, intensity = 4.7) {
    const light = new THREE.RectAreaLight(colors.ceiling, intensity, width, depth);
    light.rotation.x = -Math.PI / 2;
    light.position.set(x, interiorCeilingHeight - .045, z);
    light.visible = false;
    scene.add(light);
    return light;
  }
  function ceilingFixture(room, x, z, width, depth, intensity) {
    const panel = ceilingPanel(width, depth, x, z, intensity);
    // 절개 보기에서는 여러 방의 등기구를 동시에 그리므로 면광원 대신 점광원으로 비춘다.
    const cutawayLight = new THREE.PointLight(colors.ceiling, intensity * width * depth * 2, 4.5);
    cutawayLight.position.copy(panel.position);
    cutawayLight.visible = false;
    scene.add(cutawayLight);
    return { room, panel, cutawayLight };
  }
  const ceilingLights = [
    ...ceilingPanels.map(panel => ceilingFixture(...panel)),
    ...kitchenDownlights.map(([x, z]) => ceilingFixture('kitchen', x, z, .15, .15, 55)),
    ...corridorDownlights.map(([x, z]) => ceilingFixture('corridor', x, z, .15, .15, 50)),
    ...storageLayouts.map(({ id, center: [x, z] }) => ceilingFixture(id, x, z, .12, .12, 95)),
  ];
  const roomLight = ceilingPanel(.55, .55, 0, 0);
  const vanityLights = new THREE.Group();
  const strip = powderVanity.mirrorLight;
  for (const z of strip.centersZ) {
    const light = new THREE.RectAreaLight(strip.color, 24, strip.width, strip.top - strip.bottom);
    light.position.set(strip.x + .001, (strip.bottom + strip.top) / 2, z);
    light.rotation.y = -Math.PI / 2;
    vanityLights.add(light);
  }
  vanityLights.visible = false;
  scene.add(vanityLights);
  let current = null;
  function setRoom(room) {
    if (current === room) return;
    current = room;
    scene.background = room ? horizon : backdrop;
    const openPlan = inOpenPlan(room?.id);
    for (const aperture of apertures) {
      aperture.light.visible = aperture.room === room?.id || (openPlan && inOpenPlan(aperture.room));
    }
    for (const ceiling of ceilingLights) {
      ceiling.panel.visible = ceiling.room === room?.id || (openPlan && inOpenPlan(ceiling.room));
      ceiling.cutawayLight.visible = !room;
    }
    vanityLights.visible = !room || room.id === 'powder';
    roomLight.visible = Boolean(room && room.surface !== 'bath' && !ceilingLights.some(ceiling => ceiling.room === room.id));
    if (roomLight.visible) {
      const bounds = new THREE.Box2().setFromPoints(room.boundary.map(([x, z]) => new THREE.Vector2(x, z)));
      const center = bounds.getCenter(new THREE.Vector2());
      roomLight.position.set(center.x, interiorCeilingHeight - .045, center.y);
    }
  }
  return { setRoom, setDaylightBrightness(brightness) {
    scene.backgroundIntensity = Math.max(.004, brightness);
    if (dayBackdrop) backdrop.lerpColors(nightBackdrop, dayBackdrop, Math.min(brightness, 1));
    for (const { light } of apertures) light.intensity = windowIntensity * brightness;
  }, dispose() { horizon.dispose(); } };
}

export function lightInterior(scene, renderer, { walkthrough = false } = {}) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const reflections = generator.fromScene(studio, .02, .1, 60, { size: 64 });
  studio.dispose();
  generator.dispose();
  scene.environment = reflections.texture;
  const reflectionIntensity = .24;
  scene.environmentIntensity = reflectionIntensity;

  // 밝은 천장과 강마루에서 돌아오는 빛을 구분해 그늘진 수직면에도 실내의 온기를 남긴다.
  const skyIntensity = 1.24;
  const sunIntensity = 2.30;
  const sky = new THREE.HemisphereLight(colors.skyBounce, colors.floorBounce, skyIntensity);
  const sun = new THREE.DirectionalLight(colors.sunlight, sunIntensity);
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

  function setDaylightBrightness(brightness) {
    const daylight = Math.min(brightness, 1);
    sun.intensity = sunIntensity * brightness;
    // 약한 간접광을 남겨 야간에도 조명 주변의 형태와 질감을 읽을 수 있다.
    sky.intensity = THREE.MathUtils.lerp(.025, skyIntensity, daylight);
    scene.environmentIntensity = THREE.MathUtils.lerp(.04, reflectionIntensity, daylight);
    indoors.setDaylightBrightness(brightness);
  }

  function updateShadows() { renderer.shadowMap.needsUpdate = true; }
  updateShadows();
  return { updateShadows, setRoom: indoors?.setRoom, setDaylightBrightness: indoors && setDaylightBrightness, setPlanView(plan) {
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
