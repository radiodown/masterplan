import * as THREE from 'three';

const tau = 2 * Math.PI;
const broad = [-1, -.78, -.48, -.20, -.045, 0, .045, .20, .48, .78, 1];
const bladeShapes = {
  olive: { rows: 8, sides: [-1, -.40, 0, .40, 1], taper: .83, skew: .08, fold: .11, twist: .85, wave: .014 },
  ficus: { rows: 18, sides: broad, taper: .61, skew: .09, fold: .105, twist: .51, wave: .028 },
  aglaonema: { rows: 16, sides: broad, taper: .84, skew: .27, fold: .135, twist: .66, wave: .038 },
};
// Each row has three upper surfaces followed by the paler lower epidermis.
const atlasRow = { olive: 0, pilea: 1, ficus: 2, aglaonema: 3 };
const gutter = 4.5 / 256;

export function plantLeaves(species, material, vary) {
  const positions = [], uvs = [], colors = [], indices = [];
  const point = new THREE.Vector3(), orientation = new THREE.Quaternion();
  const row = atlasRow[species];

  function leafSurface(origin, yaw, tilt, bank, young) {
    const variant = young ? 2 : Math.floor(vary(0, 2));
    const shade = vary(.80, 1.03);
    orientation.setFromEuler(new THREE.Euler(-tilt, yaw, bank, 'YXZ'));
    return (x, y, z, u, v) => {
      point.set(x, y, z).applyQuaternion(orientation).add(origin);
      const index = positions.length / 3;
      const leafU = gutter + (1 - 2 * gutter) * u, leafV = gutter + (1 - 2 * gutter) * v;
      const atlasV = (3 - row + leafV) / 4;
      for (const column of [variant, 3]) {
        positions.push(point.x, point.y, point.z);
        uvs.push((column + leafU) / 4, atlasV);
        colors.push(shade, shade, shade);
      }
      return index;
    };
  }

  // Opposite windings expose the corresponding pigment and relief on each side.
  function triangle(a, b, c) {
    indices.push(a, b, c, c + 1, b + 1, a + 1);
  }

  function blade(origin, yaw, length, width, { tilt, bank, arch, young = false }) {
    const shape = bladeShapes[species], sides = shape.sides;
    const vertex = leafSurface(origin, yaw, tilt, bank, young);
    const turn = vary(-shape.twist, shape.twist), curl = vary(-.07, .07), phase = vary(0, tau);
    const base = vertex(0, 0, 0, .5, 0);
    let previous;
    for (let j = 1; j < shape.rows; j++) {
      const t = j / shape.rows, bow = Math.sin(Math.PI * t);
      const outline = bow ** shape.taper * (1 + shape.skew * (1 - 2 * t));
      const spine = curl * length * t * t;
      const ring = sides.map(side => {
        const ripple = Math.sin(t * 2.3 * tau + phase + side) * side ** 4;
        const across = width * .5 * outline * side * (1 + .05 * side * Math.sin(t * Math.PI + phase));
        const ridge = arch * length * bow - shape.fold * width * outline * Math.abs(side);
        return vertex(spine + across * Math.cos(turn * t),
          ridge + across * Math.sin(turn * t) + width * outline * shape.wave * ripple,
          length * t, (1 + side) / 2, t);
      });
      for (let i = 0; i < sides.length - 1; i++) {
        if (previous) {
          triangle(previous[i], ring[i], previous[i + 1]);
          triangle(previous[i + 1], ring[i], ring[i + 1]);
        } else triangle(base, ring[i], ring[i + 1]);
      }
      previous = ring;
    }
    const tip = vertex(curl * length, 0, length, .5, 1);
    for (let i = 0; i < sides.length - 1; i++) triangle(previous[i], tip, previous[i + 1]);
  }

  function coin(center, yaw, diameter, tilt, young) {
    const vertex = leafSurface(center, yaw, tilt, vary(-.31, .31), young);
    const navel = vertex(0, 0, 0, .5, .46);
    const phase = vary(0, tau), cup = vary(-.094, .034), aspect = vary(.88, 1.02);
    const segments = 32;
    let previous;
    for (const radius of [.075, .24, .49, .74, 1]) {
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const angle = tau * i / segments, sin = Math.sin(angle), cos = Math.cos(angle);
        const edge = 1 + .022 * Math.cos(3 * angle + phase) + .014 * Math.sin(5 * angle + phase);
        const x = .5 * radius * sin, z = .49 * radius * cos * (1 + .085 * cos);
        const height = .037 * (1 - Math.exp(-9 * radius)) + radius ** 2 * (cup + .022 * Math.sin(3 * angle + phase));
        ring.push(vertex(diameter * x * edge * aspect, diameter * height, diameter * z * edge,
          .5 + x * .98, .46 + z));
      }
      for (let i = 0; i < segments; i++) {
        const next = (i + 1) % segments;
        if (previous) {
          triangle(previous[i], ring[i], ring[next]);
          triangle(previous[i], ring[next], previous[next]);
        } else triangle(navel, ring[i], ring[next]);
      }
      previous = ring;
    }
  }

  function mesh() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }
  return { blade, coin, mesh };
}
