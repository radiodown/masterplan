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

function rearPlate(ctx) {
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

export function dentonArtwork(kind) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'), badge = kind === 'wharfedaleBadge';
  canvas.width = badge ? 256 : 640;
  canvas.height = badge ? 152 : 640;
  const ctx = canvas.getContext('2d');
  if (badge) frontBadge(ctx);
  else rearPlate(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
