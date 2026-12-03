import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Download, RotateCcw, X } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createFrameRequest } from '../renderFrame.js';
import ThemeToggle from '../ThemeToggle.jsx';
import { doorColor, fridgeColumns, fridgeSetId } from './bespokeColumns.js';
import { makeFurnitureModels } from './furnitureModels.js';
import FridgePanels from './FridgePanels.jsx';

function productScene(host, item) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment(), generator = new THREE.PMREMGenerator(renderer);
  const reflections = generator.fromScene(room, .035);
  scene.environment = reflections.texture;
  scene.environmentIntensity = .4;
  room.dispose();
  generator.dispose();
  scene.background = new THREE.Color('#e1ddd5');
  scene.fog = new THREE.Fog('#e1ddd5', 8, 20);
  const library = makeFurnitureModels(), root = library.create(item);
  root.scale.setScalar(0);
  scene.add(root);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160),
    new THREE.MeshStandardMaterial({ color: '#d1cdc4', roughness: .96 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.001;
  floor.receiveShadow = true;
  scene.add(floor);
  // A feathered footprint holds the inset feet and toe kicks against the floor,
  // including at grazing angles where a shadow map alone loses contact.
  const size = 128, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = Math.max(0, Math.abs((x + .5) / size - .5) - .304) / .11;
    const dz = Math.max(0, Math.abs((y + .5) / size - .5) - .195) / .20;
    const opacity = Math.exp(-3.2 * (dx * dx + dz * dz));
    pixels.set([50, 44, 39, Math.round(opacity * 103)], (y * size + x) * 4);
  }
  const contactMap = new THREE.DataTexture(pixels, size, size);
  contactMap.magFilter = contactMap.minFilter = THREE.LinearFilter;
  contactMap.colorSpace = THREE.SRGBColorSpace;
  contactMap.needsUpdate = true;
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  const key = new THREE.DirectionalLight(0xfff7ec, .85);
  key.position.set(-3, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .1, far: 18 });
  key.shadow.normalBias = .0015;
  key.shadow.bias = -.00008;
  key.shadow.radius = 6;
  key.shadow.blurSamples = 8;
  key.shadow.intensity = .48;
  scene.add(key);
  RectAreaLightUniformsLib.init();
  function softbox(color, intensity, width, height, x, y, z) {
    const light = new THREE.RectAreaLight(color, intensity, width, height);
    light.position.set(x, y, z);
    light.lookAt(0, .91, 0);
    scene.add(light);
  }
  softbox(0xfff8ef, 4.8, 2.6, 2.1, -1.95, 2.8, 2.35);
  softbox(0xf4f7ff, 5.8, .92, 2.7, 1.43, 1.10, 2.6);
  softbox(0xf3f5ff, 4.4, 1.3, 2, -1.7, 2.10, -1.16);
  const camera = new THREE.PerspectiveCamera(24, 1, .012, 120);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * .495;
  const frame = createFrameRequest(() => renderer.render(scene, camera));
  controls.addEventListener('change', frame.request);
  let straightOn = false;
  function reset(front = false) {
    straightOn = front;
    const w = root.scale.x, h = root.scale.y, d = root.scale.z;
    const span = Math.max(h, (w + d * .43) / camera.aspect);
    const distance = span * .65 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + d * .3;
    controls.target.set(0, h * .49, 0);
    const direction = front ? new THREE.Vector3(0, .003, 1) : new THREE.Vector3(-.46, .22, 1).normalize();
    camera.position.copy(controls.target).addScaledVector(direction, distance);
    controls.minDistance = Math.max(w, h, d) * .62;
    controls.maxDistance = Math.max(distance * 2.4, controls.minDistance * 2);
    controls.update();
    frame.request();
  }
  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    reset(straightOn);
  }
  function update(next) {
    library.updateDoorColors(root, next);
    if (root.scale.x !== next.width / 1000 || root.scale.y !== next.height / 1000 || root.scale.z !== next.depth / 1000) {
      root.scale.set(next.width / 1000, next.height / 1000, next.depth / 1000);
      contact.scale.set(root.scale.x * 1.5, root.scale.z * 2.1, 1);
      renderer.shadowMap.needsUpdate = true;
      reset(straightOn);
    }
    frame.request();
  }
  host.append(renderer.domElement);
  update(item);
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  return {
    update, reset,
    dispose() {
      observer.disconnect();
      controls.dispose();
      frame.cancel();
      library.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      contact.geometry.dispose();
      contact.material.dispose();
      contactMap.dispose();
      key.shadow.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function FridgeShowroom({ item, commit, close }) {
  const host = useRef(null), scene = useRef(null), initial = useRef(item);
  const [unavailable, setUnavailable] = useState(false), [saving, setSaving] = useState(false);
  const [exportError, setExportError] = useState(false);
  useLayoutEffect(() => {
    try { scene.current = productScene(host.current, initial.current); }
    catch { setUnavailable(true); }
    return () => { scene.current?.dispose(); scene.current = null; };
  }, []);
  useLayoutEffect(() => { scene.current?.update(item); }, [item]);
  async function download() {
    setSaving(true);
    setExportError(false);
    const library = makeFurnitureModels();
    try {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const root = library.create(item);
      root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
      const data = await new GLTFExporter().parseAsync(root, { binary: true });
      const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Samsung-Bespoke-1Door-Trio.glb';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    catch { setExportError(true); }
    finally { library.dispose(); setSaving(false); }
  }
  const dimensions = [item.width, item.depth, item.height].map(n => n.toLocaleString('ko-KR')).join(' × ');
  return <div className="fridge-showroom">
    <header className="fridge-showroom-header">
      <div><p>삼성전자 <span> / </span> BESPOKE</p><h1>키친핏 1도어 3종 세트</h1></div>
      {close ? <button type="button" onClick={close} aria-label="제품 보기 닫기"><X size={20} /></button>
        : <div className="fridge-header-actions">
          <a href={'/studio/?room=kitchen&select=' + fridgeSetId}><ArrowLeft size={15} />내 집 편집기</a>
          <ThemeToggle />
        </div>}
    </header>
    <div className="fridge-showroom-body">
      <div className="fridge-stage">
        <div ref={host} className="fridge-viewport" role="img" aria-label="삼성 키친핏 냉장·냉동·김치냉장고 3D 외관">
          {unavailable && <div className="fridge-flat-preview">
            <div>{fridgeColumns.map(column => <i key={column.key} style={{ backgroundColor: doorColor(item, column) }} />)}</div>
            <p>패널 색상 미리보기 · 3D 보기에는 WebGL 2가 필요합니다.</p>
          </div>}
        </div>
        {!unavailable && <div className="fridge-view-tools">
          <span>드래그로 회전 · 스크롤로 확대</span><div>
            <button type="button" onClick={() => scene.current?.reset(true)}>정면</button>
            <button type="button" onClick={() => scene.current?.reset()}><RotateCcw size={13} />기본 시점</button>
          </div>
        </div>}
      </div>
      <div className="fridge-options">
        <FridgePanels item={item} commit={commit} />
        <div className="fridge-specs"><h2>제품 구성</h2>
          {fridgeColumns.map(spec => <a key={spec.key} href={'https://www.samsung.com/sec/support/model/' + spec.sku + '/'}
            target="_blank" rel="noopener"><strong>{spec.label} <span>{spec.capacity} L</span></strong>
            <span>{spec.sku} <ArrowUpRight size={11} /></span></a>)}
          <p>가로 × 깊이 × 높이<strong>{dimensions} mm</strong></p>
        </div>
        <button type="button" className="fridge-export" disabled={saving} onClick={download}>
          <Download size={16} /> {saving ? '모델 저장 중…' : '3D 모델 저장 (.glb)'}
        </button>
        {exportError && <p role="alert">모델을 저장하지 못했어요. 다시 시도해 주세요.</p>}
      </div>
    </div>
  </div>;
}
