import { DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, Vector3 } from 'three';

// Bake the strip's diffuse light on the tiled recess in room-local metres. The
// cutaway can then show both vanities without evaluating either light per pixel.
export function bakeVanityLight(light, shelfTop, wallX) {
  const width = 96, height = 32;
  const span = light.width + .16, bottom = shelfTop - .03;
  const rise = light.position.y + .03 - bottom;
  const start = light.position.z - span / 2;
  const dx = light.position.x - wallX;
  const direction = new Vector3(0, 0, -1).applyQuaternion(light.quaternion);
  const samples = 24, sampleWidth = light.width / samples;
  const sampleArea = sampleWidth * light.height;
  const data = new Uint16Array(width * height * 4);
  for (let row = 1; row < height - 1; row++) {
    const y = bottom + (row + .5) / height * rise;
    const dy = light.position.y - y;
    if (y < shelfTop || dy < 0) continue;
    const projectedArea = sampleArea * dx * Math.max(0, -dx * direction.x - dy * direction.y);
    for (let col = 1; col < width - 1; col++) {
      const z = start + (col + .5) / width * span;
      let irradiance = 0;
      for (let i = 0; i < samples; i++) {
        const dz = light.position.z - light.width / 2 + (i + .5) * sampleWidth - z;
        const distanceSq = dx * dx + dy * dy + dz * dz;
        irradiance += projectedArea / (distanceSq * distanceSq);
      }
      const energy = irradiance * light.intensity;
      const offset = (row * width + col) * 4;
      data[offset] = DataUtils.toHalfFloat(energy * light.color.r);
      data[offset + 1] = DataUtils.toHalfFloat(energy * light.color.g);
      data[offset + 2] = DataUtils.toHalfFloat(energy * light.color.b);
      data[offset + 3] = DataUtils.toHalfFloat(1);
    }
  }
  const texture = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  texture.colorSpace = LinearSRGBColorSpace;
  texture.channel = 1;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, uv(z, y) { return [(z - start) / span, (y - bottom) / rise]; } };
}
