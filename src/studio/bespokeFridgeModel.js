import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { columnCenter, columnWidth, doorColor, fridgeColumns, fridgeSetId, fridgeSetSize } from './bespokeColumns.js';
import { turnedProfile } from './furnitureGeometry.js';

// The rear service cover is stamped sheet metal. The openings go through the
// sheet, with a dark backing set a few millimetres behind the bent lips.
function ventCover() {
  const plate = new THREE.Shape();
  const half = .254, h = .157;
  plate.moveTo(-half, 0);
  plate.lineTo(half, 0);
  plate.lineTo(half, h - .009);
  plate.lineTo(half - .009, h);
  plate.lineTo(-half + .009, h);
  plate.lineTo(-half, h - .009);
  plate.closePath();
  for (const cx of [-.119, .119]) {
    for (let row = 0; row < 6; row++) {
      const y = .025 + row * .019, r = .004, halfSlot = .095;
      const slot = new THREE.Path();
      slot.moveTo(cx - halfSlot, y - r);
      slot.lineTo(cx + halfSlot, y - r);
      slot.absarc(cx + halfSlot, y, r, -Math.PI / 2, Math.PI / 2);
      slot.lineTo(cx - halfSlot, y + r);
      slot.absarc(cx - halfSlot, y, r, Math.PI / 2, 1.5 * Math.PI);
      plate.holes.push(slot);
    }
  }
  return new THREE.ExtrudeGeometry(plate, {
    depth: .0014, curveSegments: 5, bevelEnabled: true, bevelSegments: 1, bevelSize: .0004, bevelThickness: .0004,
  });
}

export function bespokeFridgeSet(part, { d, h, get, label }) {
  const w = columnWidth / 1000, front = d / 2, back = -d / 2;
  const shell = get('#4c4b4b', 'powderCoat'), trim = get('#545758', 'satin');
  const seal = get('#242628', 'rubber'), steel = get('#9d9d99', 'brushedSteel');
  const glass = get('#ffffff', 'bespokeGlass'), touch = get('#42474a', 'lacquer');
  const doorBottom = .028, doorTop = h - .003, doorHeight = doorTop - doorBottom;
  const doorY = (doorBottom + doorTop) / 2, cabinetFront = front - .072, cabinetBack = back + .010;

  // Side skins, compressed magnetic seal and the folded door casing step down
  // separately. From the front only the hairline rim around the panel shows.
  part.box(shell, 0, (h + .043 - .011) / 2, (cabinetBack + cabinetFront) / 2,
    w, h - .043 - .011, cabinetFront - cabinetBack, .005);
  part.box(seal, 0, doorY - .004, cabinetFront + .004, w - .021, doorHeight - .024, .013, .0045);
  part.box(trim, 0, doorY, front - .0355, w - .003, doorHeight, .057, .003);
  part.box(seal, 0, doorY, front - .007, w - .005, doorHeight - .002, .003, .0012);
  part.put(glass, new RoundedBoxGeometry(w - .007, doorHeight - .004, .006, 3, .0018), 0, doorY, front - .003);

  // The touch strip sits on the left return of the door, opposite the right hinge.
  const touchX = -w / 2 + .0033, touchY = h * .59;
  part.box(seal, touchX, touchY, front - .025, .006, .124, .027, .003);
  part.box(touch, touchX - .0016, touchY, front - .025, .0025, .113, .020, .0012);
  part.box(steel, touchX - .0028, touchY, front - .024, .0007, .025, .0016, .0003);

  const hingeX = w / 2 - .057;
  part.box(seal, hingeX, h - .013, cabinetFront - .011, .097, .012, .142, .005);
  part.box(trim, hingeX, h - .0087, cabinetFront - .011, .093, .016, .138, .0055);
  for (const z of [cabinetFront - .058, cabinetFront + .025]) {
    part.put(steel, new THREE.CylinderGeometry(.0035, .0035, .001, 16), hingeX, h - .0007, z);
    part.put(seal, new THREE.PlaneGeometry(.0036, .0008), hingeX, h, z, -Math.PI / 2);
  }

  part.box(seal, 0, .034, -.006, w - .025, .038, d - .057, .005);
  part.box(trim, 0, .025, front - .028, w - .023, .014, .018, .002);
  for (const x of [-w / 2 + .057, w / 2 - .057]) {
    for (const z of [back + .070, front - .060]) {
      part.put(steel, new THREE.CylinderGeometry(.011, .011, .018, 16), x, .024, z);
      part.put(seal, turnedProfile([[0, 0], [.020, 0], [.024, .002], [.024, .008],
        [.022, .010], [.022, .013], [.018, .016], [0, .016]], 28), x, 0, z);
    }
  }

  part.box(steel, 0, (h + .210 - .032) / 2, back + .010, w - .029, h - .210 - .032, .011, .004);
  for (const x of [-.208, .208]) {
    part.box(steel, x, (h + .292 - .096) / 2, back + .0051, .014, h - .292 - .096, .0055, .0026);
  }
  part.box(seal, 0, .128, back + .010, .516, .171, .008, .004);
  part.put(trim, ventCover(), 0, .049, back + .002, 0, Math.PI);
  for (const x of [-.119, .119]) {
    for (let row = 0; row < 6; row++) {
      part.put(steel, new THREE.BoxGeometry(.189, .0022, .0045), x, .076 + row * .019, back + .003, -.34);
    }
  }
  for (const x of [-.242, .242]) for (const y of [.060, .190]) {
    part.put(steel, new THREE.CylinderGeometry(.0035, .0043, .0018, 16), x, y, back + .0012, -Math.PI / 2);
    part.put(seal, new THREE.PlaneGeometry(.0036, .0009), x, y, back, 0, Math.PI);
  }

  const bounds = new THREE.Box3(new THREE.Vector3(-w / 2, 0, back), new THREE.Vector3(w / 2, h, front));
  const column = part.finish(bounds);
  column.children.find(mesh => mesh.material === glass).name = 'DoorPanel';
  const labelGeometry = new THREE.PlaneGeometry(.105 / w, .046 / h);
  const set = new THREE.Group();
  set.name = fridgeSetId;
  for (const [index, spec] of fridgeColumns.entries()) {
    const unit = column.clone();
    unit.name = spec.sku;
    unit.userData = { appliance: spec.key, capacityLitres: spec.capacity };
    const plate = new THREE.Mesh(labelGeometry, label(spec));
    plate.name = 'RatingPlate';
    plate.position.set(-.133 / w, .278 / h, (back + .0041) / d);
    plate.rotation.y = Math.PI;
    unit.add(plate);
    unit.scale.x = columnWidth / fridgeSetSize[0];
    unit.position.x = columnCenter(index);
    set.add(unit);
  }
  return set;
}

export function makeDoorMaterials(root) {
  return root.children.map((unit) => {
    const panel = unit.getObjectByName('DoorPanel');
    panel.material = panel.material.clone();
    panel.material.name = unit.name + '_DoorPanel';
    return panel.material;
  });
}

export function setDoorColors(materials, item) {
  materials.forEach((material, index) => material.color.set(doorColor(item, fridgeColumns[index])));
}
