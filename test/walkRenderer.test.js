import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { createWalkRenderer } from '../src/studio/walkRenderer.js';

test('보행 깊이 패스는 불투명 표면의 배치와 인스턴스를 따르고 가구 수정 후 다시 만든다', () => {
  const scene = new Scene(), group = new Group(), camera = new PerspectiveCamera();
  const geometry = new BoxGeometry(), solid = new MeshStandardMaterial();
  const glass = new MeshStandardMaterial({ transparent: true, opacity: .3 });
  const couch = new Mesh(geometry, solid);
  const mixed = new Mesh(geometry, [solid, glass]);
  const walls = new InstancedMesh(geometry, [solid, solid], 2);
  scene.add(group, walls);
  group.add(couch, mixed);
  let depthScene;
  const renderer = {
    autoClearDepth: true, autoClearColor: true,
    render(subject, camera) {
      if (subject === scene) {
        subject.updateMatrixWorld();
        subject.onBeforeRender(this, subject, camera, null);
        assert.equal(this.autoClearDepth, false);
      } else {
        assert.equal(this.autoClearDepth, true);
        assert.equal(this.autoClearColor, false);
        depthScene = subject;
      }
    },
  };
  const walk = createWalkRenderer(renderer, scene);
  const before = scene.onBeforeRender;
  walk.render(camera);
  assert.equal(depthScene.children.length, 2);
  const [couchDepth, wallDepth] = depthScene.children;
  assert.equal(couchDepth.matrixWorld, couch.matrixWorld);
  assert.equal(couchDepth.geometry, geometry);
  assert.equal(couchDepth.material.colorWrite, false);
  assert.equal(wallDepth.count, walls.count);
  assert.notEqual(wallDepth.instanceMatrix, walls.instanceMatrix);
  assert.equal(wallDepth.material.length, walls.material.length);

  group.position.x = 2;
  walk.render(camera);
  assert.equal(depthScene.children[0], couchDepth);
  assert.equal(couchDepth.matrixWorld.elements[12], 2);
  group.remove(couch);
  walls.count = 1;
  walk.invalidate();
  walk.render(camera);
  assert.equal(depthScene.children.length, 1);
  assert.equal(depthScene.children[0].count, 1);
  assert.equal(renderer.autoClearDepth, true);
  assert.equal(renderer.autoClearColor, true);
  assert.equal(scene.onBeforeRender, before);

  walk.dispose();
  assert.equal(depthScene.children.length, 0);
  walls.dispose();
  geometry.dispose();
  solid.dispose();
  glass.dispose();
});

test('반사 범위는 텍스처 필터의 여백을 포함하고 카메라를 걸치면 전체를 그린다', () => {
  const scene = new Scene(), camera = new PerspectiveCamera();
  const mirror = new Reflector(new PlaneGeometry(1, 1), { textureWidth: 128, textureHeight: 64 });
  scene.add(mirror);
  const target = mirror.getRenderTarget();
  const projection = mirror.material.uniforms.textureMatrix.value;
  projection.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, 1, 0, 0, 0, 0, 1);
  let scissor;
  const renderer = {
    autoClearDepth: true, autoClearColor: true,
    render(subject) {
      if (subject === scene) subject.onBeforeRender(this, scene, camera, target);
    },
    setRenderTarget(bound) {
      assert.equal(bound, target);
      scissor = bound.scissorTest ? bound.scissor.toArray() : null;
    },
  };
  const walk = createWalkRenderer(renderer, scene);
  walk.render(camera);
  assert.deepEqual(scissor, [30, 14, 68, 36]);
  assert.equal(target.scissorTest, false);
  assert.deepEqual(target.scissor.toArray(), [0, 0, 128, 64]);
  projection.elements[3] = 3;
  walk.render(camera);
  assert.equal(scissor, null);
  walk.dispose();
  mirror.geometry.dispose();
  mirror.dispose();
});
