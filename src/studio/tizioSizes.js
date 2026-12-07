export const tizioDefaultId = 'A005010';
export const tizioClassicId = 'A009010';
export const tizioClassicLedId = 'A009210';

// Length, base diameter and height follow Artemide's European table models (mm).
// The side drawings give the two pivot-to-pivot lengths and the dimensions of the folded head.
const classicPose = { size: [780, 110, 660], baseHeight: 81, pivotHeight: 274, lowerArm: 347, upperArm: 491, head: [130, 60, 46] };
export const tizioSizes = [
  { id: 'A008100', label: '미니 (Micro)', title: '미니', english: 'Micro', page: 571080, size: [495, 90, 430],
    baseHeight: 70, pivotHeight: 192, lowerArm: 211, upperArm: 300, head: [99, 43, 36] },
  { id: tizioDefaultId, label: '35', title: '35', english: '35', page: 572115, size: [650, 100, 560],
    baseHeight: 77, pivotHeight: 235, lowerArm: 289, upperArm: 410, head: [109, 53, 45] },
  { id: tizioClassicId, label: '클래식', title: '클래식', english: 'Classic', page: 18882, ...classicPose },
  { id: tizioClassicLedId, label: '클래식 LED', title: '클래식 LED', english: 'LED', page: 572435, ...classicPose },
];

const sizeFamily = { name: '티지오', english: 'Tizio', options: tizioSizes };

function tableLamp(variant) {
  const { id, title, english, page, size, baseHeight, pivotHeight, lowerArm, upperArm, head } = variant;
  const [width, diameter, height] = size, [headLength, , headHeight] = head;
  const rise = 9 * Math.PI / 180;
  const headX = width / 2 - .62 * headLength, headY = height - .49 * headHeight;
  const elbowX = headX - upperArm * Math.cos(rise), elbowY = headY - upperArm * Math.sin(rise);
  const baseOffsetX = Math.round(elbowX + Math.sqrt(lowerArm ** 2 - (elbowY - pivotHeight) ** 2));
  const lightX = headX + .19 * headLength, lightY = headY - .36 * headHeight;
  return [id, {
    brand: 'Artemide', type: 'lamp', model: 'tizio', catalogId: tizioDefaultId, sizeFamily, listed: id === tizioDefaultId,
    name: '티지오 ' + title + ' 데스크 램프', catalogName: '티지오 데스크 램프', size, color: '#27282a',
    mount: 'surface', baseDiameter: diameter, baseOffsetX,
    finish: id === tizioClassicLedId ? 'Tizio LED · 블랙 · 3000K · 내장 디머' : 'Tizio ' + english + ' · 블랙 · 알루미늄 평행 암과 균형추',
    url: 'https://www.artemide.com/en/product/modalProdotto?id=' + page,
    pose: { baseHeight, pivotHeight, elbowX, elbowY, headX, headY, head },
    lights: [{ position: [lightX / width, lightY / height, 0], direction: [.10, -1, 0],
      color: 0xffdfb4, intensity: english === 'Micro' ? 1.65 : 2.1, reach: 2.5, angle: .72 }],
  }];
}

export const tizioProducts = Object.fromEntries(tizioSizes.map(tableLamp));
