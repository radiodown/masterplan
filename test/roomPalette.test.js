import test from 'node:test';
import assert from 'node:assert/strict';
import { rooms } from '../src/floorPlan84b.js';
import { finishes84b, roomFinishes } from '../src/finishSchedule84b.js';
import { applyPreset, exampleLayout, presetFurniture, presets, validateItems } from '../src/studio/layout.js';
import { currentRoomPalette, livingSchemes } from '../src/studio/roomPalette.js';

const room = id => rooms.find(space => space.id === id);
const share = (rows, color) => rows.find(row => row.color === color)?.percent ?? 0;

test('모든 공간의 빈 배치와 예시 배치는 서로 다른 색을 집계하고 0.1% 단위로 100%가 된다', () => {
  for (const space of rooms) {
    for (const items of [[], exampleLayout]) {
      const rows = currentRoomPalette(space, items);
      assert.equal(new Set(rows.map(row => row.color)).size, rows.length, space.id);
      assert.equal(rows.reduce((total, row) => total + Math.round(row.percent * 10), 0), 1000, space.id);
      assert.ok(share(rows, finishes84b[roomFinishes(space).floor].color) > 0, space.id);
      assert.ok(share(rows, finishes84b[roomFinishes(space).wall].color) > 0, space.id);
      assert.ok(rows.every(row => row.label && row.sources.length && row.percent >= 0), space.id);
    }
  }
});

test('거실 아트월과 두 욕실의 각기 다른 벽 타일, 기본형 주방 마감을 반영한다', () => {
  assert.ok(share(currentRoomPalette(room('living'), []), finishes84b.art.color) > 0);
  for (const [id, finish] of [['shared-bath', 'sharedBath'], ['primary-bath', 'primaryBath']]) {
    assert.ok(share(currentRoomPalette(room(id), []), finishes84b[finish].color) > 50);
  }
  const basic = currentRoomPalette(room('kitchen'), [], true);
  const standard = currentRoomPalette(room('kitchen'), [], false);
  assert.ok(share(basic, finishes84b.basicWorktop.color) > 0);
  assert.equal(share(basic, finishes84b.upperCabinet.color), 0);
  assert.ok(share(standard, finishes84b.upperCabinet.color) > 0);
  assert.ok(share(standard, finishes84b.worktop.color) > 0);
});

test('이동·크기 변경과 공용 경계의 가구는 한 공간에만 반영한다', () => {
  const sofa = exampleLayout.find(item => item.id === 'example-sofa');
  const start = share(currentRoomPalette(room('living'), [sofa]), '#596063');
  assert.ok(start > 0);
  assert.ok(share(currentRoomPalette(room('living'), [{ ...sofa, width: sofa.width * 2 }]), '#596063') > start);
  for (const [x, z, owner] of [[6000, 9620, 'kitchen'], [6000, 10471, 'kitchen'], [120, 300, null]]) {
    const placed = [{ ...sofa, x, z }];
    assert.deepEqual(rooms.filter(space => share(currentRoomPalette(space, placed), '#596063') > 0).map(space => space.id),
      owner ? [owner] : []);
  }
});

test('맞춤 냉장고 도어는 같은 색을 합산하고 색·출처를 함께 갱신한다', () => {
  const fridge = exampleLayout.find(item => item.id === 'example-fridge');
  const recolored = { ...fridge, panelColors: { fridge: '#123ABC', kimchi: '#123abc' } };
  const palette = currentRoomPalette(room('kitchen'), [recolored]);
  const both = palette.find(row => row.color === '#123abc');
  assert.equal(both.sources.length, 2);
  const one = currentRoomPalette(room('kitchen'), [{ ...fridge, panelColors: { fridge: '#123abc' } }]);
  assert.ok(Math.abs(both.percent - 2 * share(one, '#123abc')) <= .11);
  assert.equal(share(currentRoomPalette(room('kitchen'), [fridge]), '#123abc'), 0);
});

test('거실 배색안은 앞서 제안한 커튼·러그, 소파, 목재, 쿠션 순서의 목표 비율을 유지한다', () => {
  assert.deepEqual(livingSchemes.oak.colors.map(row => row[2]), [47, 28, 19, 6]);
  assert.deepEqual(livingSchemes.cognac.colors.map(row => row[2]), [40, 32, 22, 6]);
});

test('서재형 거실 미리보기는 러그를 포함해 저장한 실제 배치의 팔레트와 같다', () => {
  const preview = currentRoomPalette(room('living'), presetFurniture(presets.library));
  const restored = validateItems(JSON.parse(JSON.stringify(applyPreset(exampleLayout, 'library'))));
  assert.deepEqual(currentRoomPalette(room('living'), restored), preview);
  assert.ok(share(preview, '#cdbd9f') > 0);
});
