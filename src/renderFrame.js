export function createFrameRequest(callback) {
  let frame;
  function run(time) {
    frame = undefined;
    callback(time);
  }
  return {
    request() {
      if (frame === undefined) frame = requestAnimationFrame(run);
    },
    cancel() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    },
  };
}
