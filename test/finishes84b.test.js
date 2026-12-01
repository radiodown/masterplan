import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { facadeOpenings, interiorCeilingHeight, interiorWalls, perimeterWalls, rooms } from '../src/floorPlan84b.js';
import { finishes84b, roomFinishes } from '../src/finishSchedule84b.js';
import { makeWallCladding } from '../src/wallFinishes.js';

test('두 욕실은 300각 바닥을 공유하고 실별 벽 타일과 벽지를 구분한다', () => {
  const finish = id => roomFinishes(rooms.find(room => room.id === id));
  assert.equal(finish('shared-bath').floor, finish('primary-bath').floor);
  assert.equal(finishes84b[finish('shared-bath').floor].sample, 'ir-spo-white');
  assert.equal(finishes84b[finish('shared-bath').wall].sample, 'el-36lg');
  assert.equal(finishes84b[finish('primary-bath').wall].sample, 'el-7036');
  assert.equal(finish('living').floor, finish('kitchen').floor);
  assert.equal(finish('bedroom-2').wall, finish('bedroom-3').wall);
  assert.notEqual(finish('bedroom-2').wall, finish('bedroom-1').wall);
  assert.equal(finish('bedroom-2-dressing').wall, finish('pantry-2').wall);
});

test('칸막이의 양면, 창턱, 개구부와 절개 높이에 맞춰 마감한다', () => {
  const model = new THREE.Group();
  const surfaces = Object.fromEntries(Object.keys(finishes84b).map(key => [key, new THREE.MeshBasicMaterial({ name: key })]));
  const cladding = makeWallCladding(model, surfaces);
  for (const rect of [...perimeterWalls, ...interiorWalls]) cladding.addWall(rect, 0, interiorCeilingHeight);
  for (const [rect, sill] of facadeOpenings) cladding.addWall(rect, 0, sill);
  cladding.build();
  model.updateMatrixWorld();
  function at(x, y, z, dx, dz) {
    const visible = [];
    model.traverseVisible(part => { if (part.isMesh) visible.push(part); });
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz), 0, .48);
    return ray.intersectObjects(visible, false)[0]?.object.material.name;
  }
  try {
    cladding.setHeight(false);
    assert.equal(at(4.2, 1, 12.7, -1, 0), 'livingPaper');
    assert.equal(at(3.5, 1, 12.7, 1, 0), 'primaryPaper');
    assert.equal(at(4.2, .04, 12.7, -1, 0), 'trim');
    assert.equal(at(8.0, 1, 11.5, 1, 0), 'art');
    assert.equal(at(8.0, 1, 12.9, 1, 0), undefined);
    assert.equal(at(8.0, .16, 12.9, 1, 0), 'art');
    assert.equal(at(6.2, 1, 10.65, 0, -1), undefined);
    assert.equal(at(4.2, 1.7, 12.7, -1, 0), undefined);
    cladding.setHeight(true);
    assert.equal(at(4.2, 1.7, 12.7, -1, 0), 'livingPaper');
  } finally {
    cladding.dispose();
    for (const material of Object.values(surfaces)) material.dispose();
  }
});
