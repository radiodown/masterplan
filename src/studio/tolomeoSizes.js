export const tolomeoDefaultId = 'A011800';

// Basic desk pose: overall length, round base diameter, height (mm).
export const tolomeoSizes = [
  { id: tolomeoDefaultId, label: '마이크로', english: 'Micro', size: [450, 170, 370],
    shade: [110, 65], pivotHeight: 65, tube: 11, page: '1834025/tolomeo-micro-table' },
  { id: 'A015100', label: '미디', english: 'Midi', size: [600, 185, 500],
    shade: [110, 65], pivotHeight: 76, tube: 13, led: true, page: '1839720/tolomeo-midi-table' },
  { id: 'A005910', label: '미니', english: 'Mini', size: [680, 200, 540],
    shade: [148, 87], pivotHeight: 98, tube: 18, page: '1845006/tolomeo-mini-table' },
  { id: 'A001000', label: '스탠다드', english: 'Standard', size: [780, 230, 645],
    shade: [148, 87], pivotHeight: 104, tube: 18, page: '1849546/tolomeo-table' },
];

const sizeFamily = { name: '톨로메오', english: 'Tolomeo', options: tolomeoSizes };

function tableLamp({ id, label, english, size, shade, pivotHeight, tube, led = false, page }) {
  const [width, diameter, height] = size, [shadeDiameter, shadeHeight] = shade;
  const tilt = 25 * Math.PI / 180, c = Math.cos(tilt), s = Math.sin(tilt);
  const r = shadeDiameter / 2, baseOffsetX = (diameter - width) / 2;
  const lipX = width / 2 - r * c, lipY = height - shadeHeight * c - .49 * r * s;
  // The socket enters the back wall of the reflector. The vertical arm swivels off-centre on the base.
  const socketX = lipX - .72 * r * c - .56 * shadeHeight * s;
  const socketY = lipY - .72 * r * s + .56 * shadeHeight * c;
  const pivotX = baseOffsetX - .31 * diameter;
  const elbowX = pivotX + .13 * diameter, elbowY = socketY;
  const hingeX = socketX - .77 * r;
  return [id, {
    brand: 'Artemide', type: 'lamp', model: 'tolomeo', catalogId: tolomeoDefaultId,
    sizeFamily, listed: id === tolomeoDefaultId, name: '톨로메오 ' + label + ' 데스크 램프',
    catalogName: '톨로메오 데스크 램프', mount: 'surface', size, color: '#b5b9b8', baseDiameter: diameter, baseOffsetX,
    finish: 'Tolomeo ' + english + ' · 알루미늄 · ' + (led ? '일체형 LED 3000 K' : '전구형'),
    url: 'https://www.artemide.com/en/subfamily/' + page,
    pose: { pivotHeight, pivotX, elbowX, elbowY, hingeX, socketX, socketY, lipX, lipY, tilt, shade, tube, led },
    lights: [{ position: [(lipX + s * 2) / width, (lipY - c * 2) / height, 0], direction: [s, -c, 0],
      color: 0xffe1ba, intensity: 2.2, reach: 2.6, angle: .80 }],
  }];
}

export const tolomeoProducts = Object.fromEntries(tolomeoSizes.map(tableLamp));
