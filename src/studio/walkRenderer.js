import { FrontSide, LessEqualDepth, Mesh, MeshBasicMaterial, Scene, Vector4 } from 'three';

// Only ordinary, fully opaque surfaces can supply depth for the original color pass.
function writesSolidDepth(material) {
  return (material.isMeshStandardMaterial || material.isMeshBasicMaterial) &&
    material.visible && !material.transparent && !material.transmission && material.depthTest &&
    material.depthWrite && material.depthFunc === LessEqualDepth && material.side === FrontSide &&
    !material.alphaTest && !material.alphaHash && !material.alphaToCoverage &&
    !material.displacementMap && !material.wireframe && !material.polygonOffset && !material.clippingPlanes;
}

// Reflector samples its target with this same projective texture matrix. Keep a
// border for linear filtering and use the full target if the plane crosses the eye.
function restrictReflection(reflector, target, corner) {
  const positions = reflector.geometry.getAttribute('position');
  const matrix = reflector.material.uniforms.textureMatrix.value;
  let minU = 1, minV = 1, maxU = 0, maxV = 0;
  for (let i = 0; i < positions.count; i++) {
    corner.set(positions.getX(i), positions.getY(i), positions.getZ(i), 1).applyMatrix4(matrix);
    if (corner.w <= .00001) {
      target.scissorTest = false;
      return;
    }
    const u = corner.x / corner.w, v = corner.y / corner.w;
    minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    minV = Math.min(minV, v); maxV = Math.max(maxV, v);
  }
  const x = Math.max(0, Math.floor(minU * target.width) - 2);
  const y = Math.max(0, Math.floor(minV * target.height) - 2);
  const right = Math.min(target.width, Math.ceil(maxU * target.width) + 2);
  const top = Math.min(target.height, Math.ceil(maxV * target.height) + 2);
  target.scissor.set(x, y, right - x, top - y);
  target.scissorTest = true;
}

export function createWalkRenderer(renderer, scene) {
  const depthScene = new Scene();
  depthScene.matrixWorldAutoUpdate = false;
  // A small bias away from the camera lets the color shader write the final
  // depth even when a driver rounds the two shaders' positions differently.
  const depthMaterial = new MeshBasicMaterial({
    colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  const reflectors = new Map();
  scene.traverse(object => {
    if (object.isReflector) reflectors.set(object.getRenderTarget(), object);
  });
  const corner = new Vector4();
  let dirty = true;

  function clearDepthMeshes() {
    for (const mesh of depthScene.children) mesh.dispose();
    depthScene.clear();
  }

  function rebuildDepthMeshes() {
    clearDepthMeshes();
    scene.traverseVisible(source => {
      if (!source.isMesh || source.isReflector || source.isSkinnedMesh || source.morphTargetInfluences) return;
      const materials = Array.isArray(source.material) ? source.material : [source.material];
      if (!materials.every(writesSolidDepth)) return;
      const mesh = source.isInstancedMesh ? source.clone(false) : new Mesh(source.geometry, depthMaterial);
      // Keep geometry groups (including gaps) when the color pass uses multiple materials.
      mesh.material = Array.isArray(source.material) ? materials.map(() => depthMaterial) : depthMaterial;
      mesh.matrixWorld = source.matrixWorld;
      mesh.layers.mask = source.layers.mask;
      depthScene.add(mesh);
    });
    dirty = false;
  }

  // Three calls this for the eye camera and for each nested reflection camera,
  // after updating world matrices and binding that camera's render target.
  function prepareCamera(renderer, scene, camera, target) {
    const reflector = reflectors.get(target);
    if (reflector) {
      restrictReflection(reflector, target, corner);
      renderer.setRenderTarget(target);
    }
    renderer.autoClearDepth = true;
    renderer.autoClearColor = false;
    renderer.render(depthScene, camera);
    renderer.autoClearColor = true;
    renderer.autoClearDepth = false;
  }

  return {
    invalidate() { dirty = true; },
    render(camera) {
      if (dirty) rebuildDepthMeshes();
      const { autoClearDepth, autoClearColor } = renderer;
      const before = scene.onBeforeRender;
      scene.onBeforeRender = prepareCamera;
      try {
        renderer.render(scene, camera);
      } finally {
        scene.onBeforeRender = before;
        renderer.autoClearDepth = autoClearDepth;
        renderer.autoClearColor = autoClearColor;
        for (const target of reflectors.keys()) {
          target.scissorTest = false;
          target.scissor.set(0, 0, target.width, target.height);
        }
      }
    },
    dispose() {
      clearDepthMeshes();
      depthMaterial.dispose();
    },
  };
}
