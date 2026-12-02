import { ShaderMaterial, Vector3 } from 'three';
import { interiorCeilingHeight } from './floorPlan84b.js';

// The baked hemisphere looks out from the cabinet centre. Projecting onto the
// room bounds keeps the tile joints in place as the eye moves along the glass.
export function makeMirrorMaterial(panorama, { centerZ, centerY, length, depth, floorY = .015, name = '욕실 거울' }) {
  return new ShaderMaterial({
    name,
    toneMapped: false, // The panorama already contains the room's final lighting.
    uniforms: {
      panorama,
      roomMin: { value: new Vector3(centerZ - length, floorY - centerY, 0) },
      roomMax: { value: new Vector3(centerZ, interiorCeilingHeight - centerY, depth) },
    },
    vertexShader: `
      varying vec2 surface;
      varying vec3 reflected;
      void main() {
        vec4 eyePosition = modelViewMatrix * vec4(position, 1.0);
        vec3 incident = isOrthographic ? vec3(0.0, 0.0, -1.0) : eyePosition.xyz;
        surface = position.xy;
        reflected = vec3(dot(incident, modelViewMatrix[0].xyz),
                         dot(incident, modelViewMatrix[1].xyz),
                        -dot(incident, modelViewMatrix[2].xyz));
        gl_Position = projectionMatrix * eyePosition;
      }`,
    fragmentShader: `
      uniform sampler2D panorama;
      uniform vec3 roomMin, roomMax;
      varying vec2 surface;
      varying vec3 reflected;
      void main() {
        vec3 origin = vec3(surface, 0.0);
        vec3 wall = mix(roomMin, roomMax, step(vec3(0.0), reflected));
        vec3 distances = abs(wall - origin) / max(abs(reflected), vec3(0.00001));
        vec3 hit = origin + reflected * min(distances.x, min(distances.y, distances.z));
        vec3 direction = normalize(hit);
        // Stereographic coordinates on the baked hemisphere.
        vec2 uv = 0.5 + 0.5 * direction.xy / (1.0 + direction.z);
        vec3 color = texture2D(panorama, uv).rgb;
        gl_FragColor = vec4(color * vec3(0.90, 0.94, 0.95), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
