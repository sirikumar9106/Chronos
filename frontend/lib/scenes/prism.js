// The inside of the clock: a live slice through a grid of five dimensional cubes, all made of glass. A flat cut through
// ordinary cubes shows shapes that change as the cut tilts; here the cut is our whole 3D space and the cubes are 5D, so
// turning them makes walls slide, open and close in ways nothing solid can.
const DENSITY = 0.85; // walls per unit of space, for each of the five directions

// How the five families of walls cross our space at a given time: a normal and an offset for each.
const slice = (time, normals, offsets) => {
  const m = Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => +(i === j)));
  const turn = (a, b, angle) => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    for (const row of m) [row[a], row[b]] = [row[a] * c - row[b] * s, row[a] * s + row[b] * c];
  };
  turn(0, 1, 0.5);
  turn(0, 2, 0.85);
  turn(1, 2, 0.7);
  turn(0, 3, 0.62 + time * 0.05);
  turn(0, 1, 0.6);
  turn(1, 4, 0.8 + time * 0.037);
  turn(2, 3, 0.9 - time * 0.029);
  turn(2, 4, 0.55 + time * 0.021);
  m.forEach((row, i) => {
    normals[i].set(row[0], row[1], row[2]).multiplyScalar(DENSITY);
    offsets[i] = 0.31 + i * 0.217 + row[3] * time * 0.05 + row[4] * 1.7;
  });
};

export const prism = (THREE) => {
  const uN = Array.from({ length: 5 }, () => new THREE.Vector3());
  const uO = [0, 0, 0, 0, 0];
  const material = new THREE.ShaderMaterial({
    uniforms: { uN: { value: uN }, uO: { value: uO } },
    vertexShader: `
      varying vec3 vP, vD;
      void main() {
        vP = position;
        vD = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uN[5];
      uniform float uO[5];
      varying vec3 vP, vD;
      // Only the deep teal and slate of the sky around the clock, with a trace of its rose: the cracks must stay brightest.
      vec3 tint(float x) {
        vec3 c = mix(vec3(0.07, 0.30, 0.31), vec3(0.15, 0.22, 0.32), smoothstep(0.2, 0.7, x));
        return mix(c, vec3(0.34, 0.19, 0.23), 0.6 * smoothstep(0.86, 0.98, x));
      }
      void main() {
        vec3 p = vP;
        vec3 d = normalize(vD);
        d = normalize(vec3(d.xy + vP.xy * 0.6, d.z)); // a wider view than the camera's, so the rooms fall away
        vec3 col = vec3(0.0);
        vec3 through = vec3(1.0);
        float gone = 0.0;
        for (int i = 0; i < 7; i++) {
          float near = 1e5;
          int wall = 0;
          vec3 n = vec3(0.0);
          for (int j = 0; j < 5; j++) { // the next wall of each family; the nearest one wins
            float q = dot(p, uN[j]) + uO[j];
            float v = dot(d, uN[j]);
            float t = abs(v) < 1e-4 ? 1e5 : ((v > 0.0 ? floor(q) + 1.0 : ceil(q) - 1.0) - q) / v;
            if (t < near) { near = t; wall = j; n = uN[j]; }
          }
          p += d * (near + 0.001);
          gone += near;
          n = normalize(n);
          float edge = 1e5;
          float id = float(wall) * 3.7;
          for (int j = 0; j < 5; j++) {
            if (j == wall) continue;
            float q = dot(p, uN[j]) + uO[j];
            edge = min(edge, abs(fract(q + 0.5) - 0.5) / length(uN[j] - n * dot(uN[j], n)));
            id += floor(q) * (1.7 + float(j) * 2.3);
          }
          float seed = fract(sin(id * 12.9898) * 43758.5453);
          float facing = abs(dot(d, n));
          float fog = exp(-gone * 0.42);
          vec3 c = tint(fract(seed * 7.3 + float(wall) * 0.21));
          // most panes are nearly clear, a few catch the light, each brighter towards one side like a cut stone
          float sheen = 0.05 + 0.6 * pow(seed, 2.0) * (0.25 + 0.75 * smoothstep(0.0, 0.7, edge)) + 0.25 * pow(1.0 - facing, 4.0);
          float line = 1.0 - smoothstep(0.002, 0.010 + gone * 0.003, edge);
          col += through * fog * c * (sheen + line * 0.2);
          through *= mix(vec3(0.9), c, 0.2) * (1.0 - sheen * 0.5);
          d = normalize(d + n * (seed - 0.5) * 0.3); // glass bends the view as it passes through
        }
        col = 1.0 - exp(-col * 2.7);
        gl_FragColor = vec4(col * mix(1.0, 0.45, smoothstep(0.55, 1.2, length(vP.xy))), 1.0); // sinks into shadow under the hull
      }`,
  });
  return { material, turn: (time) => slice(time, uN, uO) };
};
