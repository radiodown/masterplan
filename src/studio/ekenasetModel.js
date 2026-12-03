import * as THREE from 'three';
import { loft, piping, upholsteredPanel } from './furnitureGeometry.js';

// Sections run along the timber, so the grain follows each raked leg and rail into its joint.
function timber(sections, edge, grainOffset) {
  const geometry = loft(sections, edge);
  const position = geometry.attributes.position;
  const ringSize = position.count / sections.length;
  const uv = new THREE.Float32BufferAttribute(new Float32Array(position.count * 2), 2);
  for (let i = 0; i < position.count; i++) {
    const [along, , , centerX = 0, centerZ = 0] = sections[Math.floor(i / ringSize)];
    const across = position.getX(i) - centerX + position.getZ(i) - centerZ;
    uv.setXY(i, grainOffset + along, grainOffset + across);
  }
  geometry.setAttribute('uv', uv);
  return geometry;
}

function leg(footZ, shoulderZ, height, offset) {
  const at = (y, width, depth) => [y, width, depth, 0, THREE.MathUtils.lerp(footZ, shoulderZ, y / height)];
  return timber([
    at(.002, .026, .033), at(.0035, .029, .036),
    at(height - .003, .034, .043), at(height, .032, .041),
  ], .006, offset);
}

function armrest(offset) {
  const profile = [
    [-.295, .005, .006], [-.292, .024, .013], [-.285, .041, .017],
    [-.273, .049, .019], [-.251, .050, .020], [-.10, .049, .020],
    [.13, .054, .021], [.265, .054, .021], [.279, .050, .020],
    [.290, .038, .017], [.296, .022, .012], [.298, .005, .006],
  ];
  return timber(profile, .009, offset).rotateX(Math.PI / 2 - .098);
}

export function ekenaset(part, { get, color, frame }) {
  const birch = get(frame, 'wood'), cloth = get(color, 'kilanda');
  const thread = get('#b0a699', 'upholsteryThread'), glide = get('#73624e', 'paint');
  function add(name, geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    part.addMesh(mesh);
  }

  for (const side of [-1, 1]) {
    const x = side * .298, label = side < 0 ? 'L' : 'R', grainOffset = .43 * side;
    add('Front leg ' + label, leg(.352, .254, .601, grainOffset).translate(x, 0, 0), birch);
    add('Rear leg ' + label, leg(-.352, -.215, .553, grainOffset + .19).translate(x, 0, 0), birch);
    add('Armrest ' + label, armrest(grainOffset + .11).translate(x, .582, .022), birch);
    for (const footZ of [-.352, .352]) part.box(glide, x, .0013, footZ, .024, .0026, .029, .001);

    // The seat rail is deeper at the back and meets both legs below the inclined seat.
    const rail = timber([
      [-.290, .033, .067, 0, -.251], [-.287, .035, .070, 0, -.251],
      [.297, .035, .044, 0, -.321], [.300, .033, .042, 0, -.321],
    ], .005, grainOffset + .33);
    add('Side rail ' + label, rail.rotateX(Math.PI / 2).translate(side * .287, 0, 0), birch);
  }
  for (const [name, y, z] of [['Front rail', .316, .300], ['Rear rail', .253, -.288]]) {
    const rail = timber([[-.298, .050, .030], [-.296, .052, .032], [.296, .052, .032], [.298, .050, .030]], .004, z);
    add(name, rail.rotateZ(-Math.PI / 2).translate(0, y, z), birch);
  }

  function pad(name, { width, length, thickness, edge, crown, inset, pitch, y, z }) {
    const panel = upholsteredPanel(width, thickness, length, edge, crown, false, .010);
    add(name, panel.rotateX(pitch).translate(0, y, z), cloth);
    const seam = piping(width - 2 * inset, length - 2 * inset, edge - inset, .00085, .014);
    // The stitch sits on the rolled edge and follows the slight crown of the cover.
    const rise = Math.sqrt(1 - (1 - inset / edge) ** 2);
    const base = thickness / 2 - edge + edge * rise;
    const p = seam.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = 2 * p.getX(i) / width, v = 2 * p.getZ(i) / length;
      p.setY(i, p.getY(i) + base + crown * rise * (1 - u ** 4) * (1 - v ** 4));
    }
    add(name + ' seam', seam.rotateX(pitch).translate(0, y, z), thread);
  }
  pad('Seat', { width: .550, length: .595, thickness: .095, edge: .025, crown: .016,
    inset: .004, pitch: -.137, y: .354, z: .063 });
  pad('Backrest', { width: .546, length: .459, thickness: .084, edge: .031, crown: .019,
    inset: .010, pitch: 1.247, y: .526, z: -.263 });
}
