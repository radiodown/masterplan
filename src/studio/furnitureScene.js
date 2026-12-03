import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rooms } from '../floorPlan84b.js';
import { mountingOf, pointInBoundary } from './layout.js';
import { furnitureModelKey, furnishingColor, productOf, roundRugId } from './productCatalog.js';
import { makeFurnitureModels } from './furnitureModels.js';
import { setSpeakerOptions } from './wharfedaleModels.js';
import { attachLampLights, setSuspensionLength } from './lampModels.js';

export function makeFurniture(renderer, onTextureLoad) {
  // Leave room for interior lighting and PBR materials in the fragment shader.
  const lightCapacity = Math.max(4, Math.floor((renderer.capabilities.maxFragmentUniforms - 160) / 16));
  const group = new THREE.Group(), instances = new Map();
  const models = makeFurnitureModels(onTextureLoad);
  const powered = [];
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, .09);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const selection = new THREE.LineSegments(new THREE.EdgesGeometry(unitBox), new THREE.LineBasicMaterial({ color: '#d18447' }));
  unitBox.dispose();
  selection.visible = false;
  group.add(selection);

  const disc = new THREE.CylinderGeometry(.5, .5, 1, 40);
  const frontDisc = disc.clone().rotateX(Math.PI / 2);
  const colors = new Map();
  function finish(color) {
    if (!colors.has(color)) colors.set(color, new THREE.MeshStandardMaterial({ color, roughness: .6 }));
    return colors.get(color);
  }
  const glass = new THREE.MeshStandardMaterial({ color: '#394449', roughness: .2, metalness: .24 });
  const charcoal = finish('#373a37');

  function applianceOrCustom(item) {
    const root = new THREE.Group();
    const tone = finish(furnishingColor(item));
    function piece(x, y, z, w, h, d, material = tone, geometry = rounded) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    if (item.type === 'fridge') {
      piece(0, .5, -.052, 1, 1, .896, charcoal);
      for (const x of [-.253, .253]) {
        piece(x, .72, .45, .485, .56, .1);
        piece(x, .21, .45, .485, .41, .1);
      }
    } else if (item.type === 'laundry') {
      const tower = productOf(item)?.tower;
      piece(0, .5, -.028, 1, 1, .94);
      const diameter = Math.min(item.width * .79, item.height * (tower ? .37 : .66));
      for (const center of tower ? [.245, .75] : [.48]) {
        piece(0, center, .455, diameter / item.width, diameter / item.height, .084, charcoal, frontDisc);
        piece(0, center, .486, diameter * .85 / item.width, diameter * .85 / item.height, .028, glass, frontDisc);
      }
      piece(tower ? 0 : .24, tower ? .50 : .895, .463, tower ? .37 : .31, .066, .062, charcoal);
    } else if (item.type === 'robot') {
      piece(0, .545, -.245, 1, .91, .51);
      piece(0, .044, 0, 1, .088, 1, charcoal);
      piece(0, .158, .14, .807, .183, .714, tone, disc);
      piece(0, .243, .11, .22, .028, .18, charcoal, disc);
    } else {
      piece(0, .5, 0, 1, 1, 1);
    }
    return root;
  }

  return {
    group,
    update(items) {
      let addedModel = false;
      const ids = new Set(items.map(item => item.id));
      for (const [id, instance] of instances) {
        if (!ids.has(id)) {
          group.remove(instance.root);
          models.release(instance.root);
          instances.delete(id);
        }
      }
      powered.length = 0;
      for (const item of items) {
        const product = productOf(item), key = furnitureModelKey(item, product);
        const aspect = item.type === 'laundry' ? item.width / item.height : 1;
        let instance = instances.get(item.id);
        if (!instance || instance.key !== key || instance.aspect !== aspect) {
          if (instance) {
            group.remove(instance.root);
            models.release(instance.root);
          }
          const root = models.create(item) ?? applianceOrCustom(item);
          addedModel = true;
          const lights = product?.type === 'lamp' && product.mount ? attachLampLights(root, product) : [];
          instance = { key, aspect, root, lights };
          instances.set(item.id, instance);
          group.add(root);
        }
        const { root } = instance;
        if (product?.cover) models.updateSofaCover(root, product.cover);
        if (product?.model === roundRugId) models.updateRugTone(root, item);
        if (product?.columns) models.updateDoorColors(root, item);
        if (product?.removableGrille) setSpeakerOptions(root, item, product);
        const x = item.x / 1000, z = item.z / 1000;
        const mount = mountingOf(item, items);
        instance.height = mount.height / 1000;
        root.position.set(x, mount.bottom / 1000, z);
        root.rotation.y = -THREE.MathUtils.degToRad(item.rotation);
        root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
        if (instance.lights.length) {
          const on = item.lightOn !== false;
          models.setLightOn(root, on);
          const room = rooms.find(room => pointInBoundary(x, z, room.boundary))?.id;
          for (const light of instance.lights) {
            light.visible = on;
            if (on) powered.push({ light, room, root });
          }
          if (product.mount === 'ceiling') setSuspensionLength(root, mount.height / item.height - 1);
        }
      }
      return addedModel;
    },
    select(id) {
      const instance = instances.get(id);
      selection.visible = Boolean(instance);
      if (!instance) return;
      const { root, height } = instance;
      selection.position.copy(root.position);
      selection.position.y += height / 2;
      selection.rotation.copy(root.rotation);
      selection.scale.set(root.scale.x + .035, height + .01, root.scale.z + .035);
    },
    lightView(position, roomId) {
      const openPlan = id => id === 'living' || id === 'kitchen';
      const nearby = powered.filter(({ room, light }) => {
        const visible = !roomId || room === roomId || (openPlan(roomId) && openPlan(room));
        light.visible = visible;
        return visible;
      });
      if (nearby.length > lightCapacity) {
        nearby.sort((a, b) => a.root.position.distanceToSquared(position) - b.root.position.distanceToSquared(position));
        for (const { light } of nearby.slice(lightCapacity)) light.visible = false;
      }
    },
    dispose() {
      models.dispose();
      for (const resource of [rounded, disc, frontDisc, selection.geometry, selection.material, glass, ...colors.values()]) resource.dispose();
      instances.clear();
      group.clear();
    },
  };
}
