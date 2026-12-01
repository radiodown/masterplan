import { Vector3 } from 'three';

const movementKeys = new Map([
  ['KeyW', [0, 1]], ['KeyS', [0, -1]], ['KeyA', [-1, 0]], ['KeyD', [1, 0]],
  ['ArrowUp', [0, 1]], ['ArrowDown', [0, -1]], ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]],
]);

export function attachViewportMovement(viewport, getMode, move, requestFrame) {
  const heldKeys = new Map();
  let frameTime;

  function moveHeldKeys(seconds) {
    let side = 0, forward = 0;
    for (const [x, z] of heldKeys.values()) {
      side += x;
      forward += z;
    }
    if (seconds > 0 && (side || forward)) move(side, forward, seconds);
  }

  function advance(time) {
    if (frameTime === undefined) return;
    moveHeldKeys(Math.min(.04, (time - frameTime) / 1000));
    frameTime = time;
    requestFrame();
  }

  function keyDown(event) {
    const mode = getMode();
    const key = event.code || event.key;
    const direction = movementKeys.get(`Key${event.key.toUpperCase()}`) ?? movementKeys.get(key);
    if (!direction || mode === 'plan' || (mode === 'orbit' && key.startsWith('Arrow')) ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    heldKeys.set(key, direction);
    if (frameTime === undefined) {
      moveHeldKeys(1 / 60);
      frameTime = performance.now();
      requestFrame();
    }
  }

  function keyUp(event) {
    heldKeys.delete(event.code || event.key);
    if (!heldKeys.size) stop();
  }

  function stop() {
    heldKeys.clear();
    frameTime = undefined;
  }

  viewport.addEventListener('keydown', keyDown);
  viewport.addEventListener('keyup', keyUp);
  viewport.addEventListener('blur', stop);
  window.addEventListener('blur', stop);
  return {
    advance, stop,
    dispose() {
      stop();
      viewport.removeEventListener('keydown', keyDown);
      viewport.removeEventListener('keyup', keyUp);
      viewport.removeEventListener('blur', stop);
      window.removeEventListener('blur', stop);
    },
  };
}

const direction = new Vector3();
const offset = new Vector3();

export function panOrbit(controls, side, forward, seconds) {
  const camera = controls.object;
  const viewHeight = camera.isOrthographicCamera
    ? (camera.top - camera.bottom) / camera.zoom
    : 2 * camera.position.distanceTo(controls.target) * Math.tan(camera.getEffectiveFOV() * Math.PI / 360);
  camera.getWorldDirection(direction);
  direction.y = 0;
  direction.normalize();
  offset.crossVectors(direction, camera.up).multiplyScalar(side).addScaledVector(direction, forward);
  offset.normalize().multiplyScalar(viewHeight * .25 * seconds);
  controls.target.add(offset);
  camera.position.add(offset);
  controls.update();
}
