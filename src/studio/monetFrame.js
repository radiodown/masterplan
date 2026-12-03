import * as THREE from 'three';

// Each pair of adjacent rails shares a 45° cut. UVs run down the length of each board.
function walnutRails(width, height, back, front) {
  const face = .019, bevel = .0012;
  const profile = [[bevel, back], [0, back + bevel], [0, front - bevel], [bevel, front],
    [face - bevel, front], [face, front - bevel], [face, back + .007],
    [face + .014, back + .007], [face + .014, back], [bevel, back]];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const positions = [], uv = [], indices = [];
  for (let side = 0; side < 4; side++) {
    let across = .08 + side * .16;
    for (let step = 1; step < profile.length; step++) {
      const [a, za] = profile[step - 1], [b, zb] = profile[step];
      const next = across + Math.hypot(b - a, zb - za) * 1.7;
      const first = positions.length / 3;
      for (const [end, inset, z, u] of [[0, a, za, across], [1, a, za, across], [1, b, zb, next], [0, b, zb, next]]) {
        const [x, y] = corners[(side + end) % 4];
        positions.push(x * (width / 2 - inset), y * (height / 2 - inset), z);
        uv.push(u, end ? .97 : .03);
      }
      indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      across = next;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function hangerPlate() {
  const shape = new THREE.Shape();
  shape.absarc(.014, 0, .006, -Math.PI / 2, Math.PI / 2);
  shape.absarc(-.014, 0, .006, Math.PI / 2, 3 * Math.PI / 2);
  shape.closePath();
  const slot = new THREE.Path();
  slot.moveTo(-.0015, .0034);
  slot.lineTo(.0015, .0034);
  slot.lineTo(.0015, .001);
  slot.absarc(0, -.001, .0025, Math.atan2(.002, .0015), Math.atan2(.002, -.0015), true);
  slot.closePath();
  shape.holes.push(slot);
  return new THREE.ExtrudeGeometry(shape, { depth: .0014, bevelEnabled: false, curveSegments: 12 });
}

export function monetFrame(part, { w, d, h, color, get, product }) {
  const front = d / 2, back = -d / 2 + .002;
  const canvasW = w - .050;
  // Getty's full-field reproduction is 2048 × 1317 px. Keep all four edges and the signature.
  const canvasH = canvasW * 1317 / 2048;
  const paintedFace = front - .005, canvasDepth = .024;
  part.put(get(color, 'walnutVeneer'), walnutRails(w, h, back, front), 0, h / 2, 0);
  part.box(get('#342b27'), 0, h / 2, back + .008, w - .044, h - .044, .005);
  part.box(get('#c8bba5', 'fabric'), 0, h / 2, paintedFace - canvasDepth / 2 - .0006, canvasW, canvasH, canvasDepth, .0005);
  part.put(get('#ffffff', 'monetPrint'), new THREE.PlaneGeometry(canvasW, canvasH), 0, h / 2, paintedFace);

  for (const side of [-1, 1]) {
    part.put(get('#8f8676', 'metal'), hangerPlate(), side * w * .32, h - .010, back - .0014);
    const pad = new THREE.CylinderGeometry(.006, .006, .002, 16).rotateX(Math.PI / 2);
    part.put(get('#453c36', 'rubber'), pad, side * (w / 2 - .012), .012, back - .001);
  }
  const root = part.finish();
  root.name = 'Claude Monet - Wheatstacks, Snow Effect, Morning (W1276)';
  root.userData.artwork = { artist: 'Claude Monet', year: 1891, catalogue: 'W1276', accession: '95.PA.63',
    collection: 'J. Paul Getty Museum', source: product.url, imageLicense: 'CC0 1.0' };
  return root;
}
