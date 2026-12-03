import * as THREE from 'three';

// Artwork uses millimetres from the centreline and the floor so the printing lines up with the hardware.
export function leakPanelArtwork(rear) {
  if (typeof document === 'undefined') return null;
  const width = rear ? 308 : 300, bottom = rear ? 22 : 25, top = rear ? 136 : 133;
  const density = 6, canvas = document.createElement('canvas');
  canvas.width = width * density;
  canvas.height = (top - bottom) * density;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(density, 0, 0, density, canvas.width / 2, top * density);
  ctx.fillStyle = rear ? '#cecbca' : '#dedddd';
  ctx.fillRect(-width / 2, -top, width, top - bottom);
  for (let line = 0; line < canvas.height; line++) {
    const fade = .012 + .016 * (.5 + .5 * Math.sin(line * 2.15) * Math.cos(line * .061));
    ctx.fillStyle = 'rgba(63,59,56,' + fade + ')';
    ctx.fillRect(-width / 2, -top + line / density, width, .095);
  }
  const ink = rear ? '#48454b' : '#19171c';
  function label(text, x, y, size, align = 'center', font = 'Arial, sans-serif', weight = 400, color = ink) {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, -y);
  }
  function line(points, color = ink, thickness = .26) {
    ctx.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) ctx.moveTo(x, -y);
      else ctx.lineTo(x, -y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }
  function frame(x, y, w, h, radius = 1.2, fill) {
    ctx.beginPath();
    ctx.roundRect(x, -y - h, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    else { ctx.strokeStyle = ink; ctx.lineWidth = .28; ctx.stroke(); }
  }
  function dot(x, y, r, color = ink) {
    ctx.beginPath();
    ctx.arc(x, -y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function logo(x, y, w, color) {
    ctx.save();
    ctx.translate(x - w / 2, -y - w * .12);
    ctx.scale(w / 100, w / 100);
    ctx.fillStyle = color;
    const wordmark = new Path2D([
      'M0 0h.7v24H0z M3 0h5.5v21H20v3H3z',
      'M24 0h.7v24H24z M27 0h16v2.8H32.2V10H42v2.6h-9.8v8.6H43V24H27z',
      'M47 24 57.4 5.4 68.4 24h-3.6L62 19.4h-9.5L50 24z M54 16.8h6.5L57.2 11z M58.8 3.7 61.1 0l14.5 24h-5.7z',
      'M79 0h.7v24H79z M82 0h5.4v9.2L97.1 0h2.9l-9.6 9.7L100 24h-3.8l-8.8-11.5V24H82z',
    ].join(' '));
    ctx.fill(wordmark, 'evenodd');
    ctx.restore();
  }
  if (!rear) {
    ctx.fillStyle = '#141317';
    ctx.fillRect(-150, -55.4, 300, 30.4);
    label('STEREO 130', 145, 124.4, 7.0, 'right', '"Times New Roman", serif', 700);
    label('input', -103, 115.7, 7.1);
    label('volume', 103, 115.7, 7.1);
    for (const [text, x] of [['bass', -52], ['direct', -20], ['treble', 15], ['balance', 52]]) label(text, x, 108.4, 5.1);
    dot(-20, 102, .7, '#5e5a5d');
    const inputs = ['', 'USB', 'OPT 1', 'OPT 2', 'COAX', 'AUX 1', 'AUX 2', 'PHONO'];
    inputs.forEach((name, i) => {
      const a = Math.PI - i * Math.PI / 7, dx = Math.cos(a), dy = Math.sin(a);
      dot(-103 + 23 * dx, 86 + 23 * dy, .65);
      if (name) label(name, -103 + 26 * dx, 86 + 23 * dy, 2.45, dx < 0 ? 'right' : 'left');
    });
    line([[-129.7, 86.9], [-127.6, 84.8], [-128.6, 84.1], [-128.6, 87.9], [-127.6, 87.1], [-129.7, 85]], ink, .37);
    logo(-121, 40.6, 39, '#f4f2f0');
    label('POWER', 128.7, 58.1, 3.5);
    ctx.beginPath(); ctx.arc(81, -40, 1.65, Math.PI, 2 * Math.PI);
    ctx.strokeStyle = '#e5e5e1'; ctx.lineWidth = .36; ctx.stroke();
    for (const x of [79.2, 82.8]) frame(x - .35, 38.8, .7, 2.2, .2, '#e5e5e1');
  } else {
    label('DSD', -119, 119, 7.4, 'center', 'Georgia, serif', 700);
    label('Direct Stream Digital', -119, 114.8, 1.95);
    frame(-104, 112, 17, 12);
    label('aptX', -95.5, 119.6, 5.5);
    label('csr', -95.5, 114.3, 3.3);
    frame(-78.5, 83.1, 66, 41);
    line([[-46, 83.1], [-46, 124.1]], ink, .22);
    label('+', -46, 113, 4); label('−', -46, 94, 4);
    label('RIGHT', -63, 82.7, 3.5); label('LEFT', -28, 82.7, 3.5);
    frame(17.5, 107.5, 65.8, 17.6, 1.6, ink);
    frame(19.2, 108.3, 62.3, 15.9, .8, '#d3d1d0');
    logo(50.4, 118.5, 27.2, ink);
    line([[21, 114], [79.6, 114]]);
    label('Integrated Amplifier', 21.1, 110.9, 2.8, 'left');
    label('MODEL: Stereo 130', 79.3, 110.9, 2.7, 'right');
    frame(-141.4, 50.6, 61.3, 46.1);
    line([[-94.2, 51], [-94.2, 83.4]]);
    line([[-138, 104.2], [-129, 104.2]], ink, .38);
    for (const x of [-136, -133.8, -131.6, -129.4]) line([[x, 104.2], [x - .8, 102.6]], ink, .28);
    line([[-131, 107.3], [-131, 104.2]]);
    frame(-117.4, 94.3, 17.7, 4.4, 0, '#cecbca'); label('ANALOG', -108.5, 96.6, 3.15);
    for (const [x, name] of [[-131, 'PHONO'], [-116.5, 'AUX1'], [-101, 'AUX2'], [-87, 'PRE']]) label(name, x, 82.9, 2.9);
    for (const [x, y, name] of [[-141.4, 74.2, 'L'], [-141.4, 61.1, 'R'], [-116.6, 50.7, 'IN'], [-87.2, 50.7, 'OUT']]) {
      frame(x - 4, y - 1.8, 8, 3.6, 0, '#cecbca'); label(name, x, y, 3.1);
    }
    frame(-9.3, 51.6, 11.7, 38.2);
    label('12V', -3.5, 91.1, 2.7); label('TRIG', -3.5, 87.6, 2.8);
    label('IN', -3.5, 81.7, 2.6); label('LINK', -3.5, 54.1, 2.6);
    frame(3.6, 51.6, 98.2, 38.2);
    frame(45.1, 88, 15.8, 3.6, 0, '#cecbca'); label('DIGITAL', 53, 89.8, 3.2);
    line([[23.5, 52], [23.5, 81.3]]);
    const digitalLabels = [[15, 85.5, 'COAX'], [15, 70, 'OPT'], [33, 77.2, 'COAX'], [51, 77.2, 'OPT2'],
      [65, 77.2, 'OPT1'], [81, 77.2, 'USB'], [94.5, 77.2, 'UPDATE']];
    for (const [x, y, name] of digitalLabels) label(name, x, y, 2.9);
    for (const [x, name] of [[15, 'OUT'], [63.5, 'IN']]) { frame(x - 4.6, 49.9, 9.2, 3.4, 0, '#cecbca'); label(name, x, 51.4, 3.2); }
    label('ON', 104.2, 109.5, 2.7); label('OFF', 134.5, 109.5, 2.7);
    label('220–240V~ 50/60Hz 200W', 119, 54, 2.7);
    label('Fuse T2.0AL 250V', 119, 50.8, 2.7);
    frame(-69.8, 64.2, 48.2, 11.2, .5);
    label('⚠   CAUTION   ⚠', -45.7, 72.4, 3.6, 'center', 'Arial, sans-serif', 700);
    label('RISK OF ELECTRIC SHOCK', -45.7, 69.7, 1.8);
    label('DO NOT OPEN', -45.7, 67.6, 1.8);
    label('AVIS : RISQUE DE CHOC ÉLECTRIQUE – NE PAS OUVRIR', -45.7, 65.4, 1.33);
    label('MADE IN P.R.C.', -45.7, 62.6, 2.1);
    label('CE', -62.7, 52.9, 6.8); label('♻', -43.5, 53, 6);
    frame(-60.6, 38.1, 34.6, 5.1, .25);
    label('SN:', -62, 40.1, 2.2, 'right');
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
