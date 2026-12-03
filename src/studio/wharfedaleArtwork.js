import * as THREE from 'three';

function frontBadge(ctx) {
  ctx.fillStyle = '#1c1a17';
  ctx.fillRect(0, 0, 256, 152);
  const foil = ctx.createLinearGradient(0, 0, 256, 120);
  foil.addColorStop(0, '#cf9a43');
  foil.addColorStop(.53, '#f0cd80');
  foil.addColorStop(1, '#c08d3c');
  ctx.fillStyle = foil;
  ctx.beginPath();
  for (const [i, [x, y]] of [[8, 9], [51, 9], [78, 65], [101, 9], [145, 9],
    [176, 65], [202, 9], [247, 9], [198, 108], [154, 108], [125, 52], [101, 108], [58, 108]].entries()) {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('W H A R F E D A L E', 128, 139, 231);
}

function dentonPlate(ctx) {
  const brass = ctx.createLinearGradient(0, 0, 640, 430);
  brass.addColorStop(0, '#ebcc83');
  brass.addColorStop(.48, '#f1dda5');
  brass.addColorStop(1, '#c9ab6a');
  ctx.fillStyle = brass;
  ctx.fillRect(0, 0, 640, 640);
  ctx.strokeStyle = '#96763c';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, 622, 622);
  ctx.fillStyle = '#30241d';
  ctx.textAlign = 'center';
  ctx.font = '32px Georgia, serif';
  ctx.fillText('DENTON  85', 320, 78);
  ctx.font = 'bold italic 40px Georgia, serif';
  ctx.fillText('Wharfedale', 320, 136);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('85th Anniversary Edition', 320, 164);
  ctx.fillStyle = '#884b34';
  ctx.fillRect(25, 242, 192, 319);
  ctx.fillRect(418, 242, 197, 319);
  ctx.fillStyle = '#f4dfaa';
  ctx.font = '16px Georgia, serif';
  const specs = ['Recommended amplifier', '20 – 120 W', 'Nominal impedance', '4 Ω', 'Frequency response', '45 Hz – 20 kHz'];
  specs.forEach((text, index) => ctx.fillText(text, 121, 278 + index * 46, 173));
  ctx.font = '19px Georgia, serif';
  ctx.fillText('Bi-Wiring', 517, 285);
  ctx.strokeStyle = '#e6cb94';
  ctx.lineWidth = 3;
  for (const [i, label] of ['HF +', 'HF −', 'LF +', 'LF −'].entries()) {
    const x = 485 + i % 2 * 22, y = 327 + i * 54;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillText(label, 559, y + 5);
  }
}

function lintonPlate(ctx) {
  const gold = ctx.createLinearGradient(0, 0, 400, 640);
  gold.addColorStop(0, '#d4b67b');
  gold.addColorStop(.52, '#e9d29b');
  gold.addColorStop(1, '#bea06a');
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, 400, 640);
  ctx.strokeStyle = '#78613e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, 6, 388, 628, 15);
  ctx.stroke();

  // 뒷면 기념 명판의 유니언 잭 모티프와 모델명.
  ctx.save();
  ctx.beginPath();
  ctx.rect(48, 31, 304, 79);
  ctx.clip();
  ctx.fillStyle = '#302c26';
  ctx.fillRect(48, 31, 304, 79);
  ctx.beginPath();
  ctx.moveTo(48, 31); ctx.lineTo(200, 113); ctx.lineTo(352, 31);
  ctx.strokeStyle = '#ead29d'; ctx.lineWidth = 22; ctx.stroke();
  ctx.strokeStyle = '#833e34'; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = '#ead29d'; ctx.fillRect(175, 31, 50, 79);
  ctx.fillStyle = '#833e34'; ctx.fillRect(185, 31, 30, 79);
  ctx.restore();
  ctx.fillStyle = '#824435';
  ctx.fillRect(48, 112, 304, 32);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5dfae';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('A N N I V E R S A R Y', 200, 135);
  ctx.fillStyle = '#392f24';
  ctx.save();
  ctx.translate(200, 233); ctx.scale(1.8, 1);
  ctx.font = '108px Arial, sans-serif';
  ctx.fillText('85', 0, 0);
  ctx.restore();
  ctx.font = 'bold italic 49px Georgia, serif';
  ctx.fillText('Wharfedale', 200, 340, 325);
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Loudspeaker manufacturers since 1932', 200, 367);
  ctx.font = '72px Arial, sans-serif';
  ctx.fillText('LINTON', 200, 479);
}

const artwork = {
  wharfedaleBadge: [256, 152, frontBadge],
  dentonPlate: [640, 640, dentonPlate],
  lintonPlate: [400, 640, lintonPlate],
};

export function wharfedaleArtwork(kind) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'), [width, height, draw] = artwork[kind];
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
