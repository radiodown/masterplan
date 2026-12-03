import * as THREE from 'three';
import { turnedProfile } from './furnitureGeometry.js';

export function tolomeo(part, get, color, product) {
  const polished = get(color, 'brushedNickel'), anodised = get('#c7c8c5', 'brushedSteel');
  const reflector = get('#edede6', 'satin'), steel = get('#929693', 'metal');
  const pins = get('#545858', 'metal'), rubber = get('#292a29', 'rubber'), lamp = get('#fff1d6', 'diffuser');
  const { pivotHeight, pivotX, elbowX, elbowY, hingeX, socketX, socketY, lipX, lipY, tilt, shade, tube, led } = product.pose;
  const base = product.baseOffsetX, radius = product.baseDiameter / 2, [diameter, h] = shade, r = diameter / 2;
  const plate = radius * .092, c = Math.cos(tilt), s = Math.sin(tilt);
  const metres = point => point.map(value => value / 1000);

  function lathe(material, profile, x, y = 0, angle = 0) {
    part.put(material, turnedProfile(profile.map(metres)).rotateZ(angle), x / 1000, y / 1000, 0);
  }
  function rod(material, a, b, radius1, radius2 = radius1) {
    part.leg(material, metres(a), metres(b), radius1 / 1000, radius2 / 1000);
  }
  function wire(material, points, wireRadius) {
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...metres(point))));
    part.put(material, new THREE.TubeGeometry(path, points.length * 4, wireRadius / 1000, 8, false), 0, 0, 0);
  }
  function joint(x, y, radius, thickness) {
    rod(pins, [x, y, -thickness / 2], [x, y, thickness / 2], radius);
    for (const side of [-1, 1]) {
      const z = side * thickness / 2;
      rod(polished, [x, y, z], [x, y, z + side * 1.6], radius * .85);
      rod(pins, [x, y, z + side * 1.6], [x, y, z + side * 2], radius * .28);
    }
  }
  function inShade(x, y, z = 0) {
    return [lipX + x * c - y * s, lipY + x * s + y * c, z];
  }

  // The swivel is near the rear edge of the weighted, polished disc.
  lathe(rubber, [[0, 0], [.93 * radius, 0], [.95 * radius, 1.4], [0, 1.4]], base);
  lathe(polished, [[0, 1.3], [radius - 1, 1.3], [radius, 2.3], [radius, plate - 1.5],
    [radius - 1.1, plate], [radius - 5, plate + .3], [0, plate + .3]], base);
  lathe(polished, [[0, plate], [tube * 1.27, plate], [tube * 1.32, plate + 2], [tube, plate + 4],
    [tube * .72, pivotHeight * .59], [tube * .57, pivotHeight * .62], [0, pivotHeight * .62]], pivotX);
  rod(steel, [pivotX, pivotHeight * .60, 0], [pivotX, pivotHeight, 0], tube * .43);

  // A short elbow linkage joins the two hollow aluminium arms. Tension wires run outside both arms.
  const kneeX = elbowX - 1.4 * tube, kneeY = elbowY - 1.65 * tube, width = tube * 1.24;
  rod(polished, [pivotX, pivotHeight, 0], [kneeX, kneeY, 0], tube * .50);
  rod(polished, [elbowX, elbowY, 0], [hingeX, socketY, 0], tube * .50);
  for (const side of [-1, 1]) {
    const z = side * width * .42;
    rod(steel, [kneeX, kneeY, z], [elbowX, elbowY, z], tube * .25);
  }
  joint(pivotX, pivotHeight, tube * .70, width);
  joint(kneeX, kneeY, tube * .52, width);
  joint(elbowX, elbowY, tube * .73, width);
  joint(hingeX, socketY, tube * .52, width * .9);
  const lowAnchor = [pivotX - 1.58 * tube, pivotHeight + 1.63 * tube, 0];
  const highAnchor = [elbowX - 1.9 * tube, elbowY + 1.87 * tube, 0];
  rod(polished, [pivotX, pivotHeight, 0], lowAnchor, tube * .24, tube * .16);
  rod(polished, [elbowX, elbowY, 0], highAnchor, tube * .24, tube * .16);
  joint(lowAnchor[0], lowAnchor[1], tube * .23, width * .49);
  joint(highAnchor[0], highAnchor[1], tube * .23, width * .49);
  for (const side of [-1, 1]) {
    const z = side * width * .18;
    rod(steel, [lowAnchor[0], lowAnchor[1], z], [kneeX - tube * .53, kneeY, z], .74);
    rod(steel, [highAnchor[0], highAnchor[1], z], [hingeX, socketY + tube * .40, z], .74);
  }

  // A horizontal lampholder enters the tilted shade from the side.
  const socketLength = socketX - hingeX;
  rod(steel, [hingeX, socketY, 0], [socketX, socketY, 0], r * .085);
  rod(anodised, [hingeX + socketLength * .43, socketY, 0], [socketX + 1, socketY, 0], r * .21, r * .245);
  rod(polished, [socketX - 3, socketY, 0], [socketX + 2, socketY, 0], r * .29);
  for (const side of [-1, 1]) {
    const z = side * r * .265;
    wire(polished, [[hingeX + .14 * socketLength, socketY, 0], [hingeX + .26 * socketLength, socketY, z],
      [socketX - .23 * socketLength, socketY, z], [socketX - .13 * socketLength, socketY, 0]], 1.65);
  }
  wire(rubber, [[hingeX - tube, socketY - .25 * tube, -.15 * tube], [hingeX + tube * .3, socketY - tube, -.42 * tube],
    [hingeX + socketLength * .42, socketY - .81 * tube, -.44 * tube], [hingeX + socketLength * .55, socketY, 0]], 1.5);
  wire(rubber, [[pivotX + 1, pivotHeight + tube, -tube * .45], [pivotX - .25 * tube, pivotHeight * .48, -tube],
    [base - .73 * radius, plate + 5, -.29 * radius], [base - .82 * radius, plate + 2, -.54 * radius],
    [base - .84 * radius, plate * .55, -.65 * radius], [base - .85 * radius, 1.8, -.78 * radius],
    [base - .86 * radius, 1.8, -.94 * radius]], 1.65);

  // Spun, open-topped reflector with a rolled lip and a slender adjustment handle below it.
  lathe(anodised, [[.975 * r, 1.4], [.985 * r, .15], [r, 0], [.998 * r, 1.3],
    [.985 * r, 3], [.515 * r, h - 1.7], [.49 * r, h], [.435 * r, h], [.428 * r, h - 1.4]], lipX, lipY, tilt);
  lathe(reflector, [[.428 * r, h - 1.4], [.491 * r, h - 2.3], [.969 * r, 2.4], [.975 * r, 1.4]], lipX, lipY, tilt);
  const handleStart = inShade(-.89 * r, .055 * h, r * .22);
  rod(polished, handleStart, inShade(-.89 * r, -.62 * r, r * .22), 1.65);
  rod(steel, handleStart, inShade(-.89 * r, -.06 * r, r * .22), 2.7);

  // Midi has a recessed LED diffuser; the socketed sizes have a frosted bulb.
  const emitter = led
    ? [[0, .46], [.25, .46], [.40, .47], [.46, .49], [.46, .53], [.40, .56], [.30, .60], [0, .60]]
    : [[0, .14], [.17, .17], [.28, .28], [.31, .43], [.28, .56], [.19, .67], [.14, .75], [0, .75]];
  lathe(lamp, emitter.map(([x, y]) => [x * r, y * h]), lipX, lipY, tilt);
  lathe(steel, [[0, .56 * h], [r * (led ? .48 : .14), .56 * h], [r * (led ? .45 : .14), .76 * h],
    [.18 * r, .80 * h], [0, .80 * h]], lipX, lipY, tilt);
}
