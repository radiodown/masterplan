export const fridgeSetId = 'bespoke-1door-trio';
export const columnWidth = 595, columnGap = 10;

// 정면에서 왼쪽부터. 모델별 전면 패널은 같은 크기이며 본체 사이에는 10 mm를 둔다.
export const fridgeColumns = [
  { key: 'fridge', label: '냉장', sku: 'RR40C7905AP', capacity: 409, color: '#eeeae1' },
  { key: 'freezer', label: '냉동', sku: 'RZ34C7905AP', capacity: 347, color: '#cab7a3' },
  { key: 'kimchi', label: '김치', sku: 'RQ34C7935AP', capacity: 347, color: '#9cae9f' },
];

export const fridgeSetSize = [columnWidth * 3 + columnGap * 2, 688, 1853];
export const doorPalette = new Map([
  ['#eeeae1', '웜 화이트'], ['#cab7a3', '샌드 베이지'], ['#9cae9f', '세이지 그린'],
  ['#91a9bc', '미스트 블루'], ['#cdaba8', '더스티 로즈'], ['#575c62', '그라파이트'],
]);

export function doorColor(item, column) {
  const value = item.panelColors?.[column.key];
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : column.color;
}

// 단위 폭 1인 가구 안에서의 중심 위치. 평면과 3D가 같은 중심 간격을 사용한다.
export function columnCenter(index) {
  return (index - 1) * (columnWidth + columnGap) / fridgeSetSize[0];
}
