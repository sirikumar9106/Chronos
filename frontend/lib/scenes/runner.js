import { pose } from '../gait';
import { orbit, shadowBlob } from './shapes';

const TAU = Math.PI * 2;
const CADENCE = 1.42; // strides per second
const TRAILS = 3; // faint copies drawn behind some dots, to suggest speed

// The body is one smooth surface: every limb is blended into its neighbours (a smooth union),
// so shoulders, hips, knees and elbows bend without seams or ball joints.
// Each dot belongs to one limb, drifts along and around it, and is pulled onto that surface on the GPU.
const vertex = (parts) => `
  #define PARTS ${parts}
  uniform vec4 uA[PARTS];
  uniform vec4 uB[PARTS];
  uniform vec2 uS[PARTS];
  uniform float uTime, uSize, uScale, uAssemble, uHover, uAspect, uCenter;
  uniform vec2 uPointer, uWind;
  uniform vec3 uLow, uHigh;
  attribute float aPart, aAlong, aAngle, aDepth, aSeed, aTrail;
  attribute vec3 aScatter;
  varying vec3 vColor;
  varying float vAlpha;

  float limb(vec3 p, int i) {
    float zs = uS[i].x;
    vec3 a = uA[i].xyz;
    vec3 b = uB[i].xyz;
    p.z /= zs; a.z /= zs; b.z /= zs;
    vec3 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float r = mix(uA[i].w, uB[i].w, h) * (1.0 + uS[i].y * sin(3.14159 * h));
    return length(pa - ba * h) - r;
  }
  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }
  float body(vec3 p) {
    float d = 1e3;
    for (int i = 0; i < PARTS; i++) d = smin(d, limb(p, i), 0.045);
    return d;
  }
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }

  void main() {
    int i = int(aPart + 0.5);
    vec3 a = uA[i].xyz;
    vec3 ba = uB[i].xyz - a;
    vec3 dir = normalize(ba + vec3(0.0, 1e-5, 0.0));
    vec3 side = normalize(vec3(dir.y, -dir.x, 0.0) + vec3(1e-5, 0.0, 0.0));

    // Dots stream slowly along their limb and around it, so the figure is never still.
    float along = fract(aAlong + uTime * (0.03 + 0.07 * aSeed));
    float s = along * 1.24 - 0.12;
    float inside = clamp(s, 0.0, 1.0);
    float cap = (s - inside) / 0.12;
    float turn = aAngle + uTime * (aSeed - 0.5) * 0.9;
    float r = mix(uA[i].w, uB[i].w, inside) * (1.0 + uS[i].y * sin(3.14159 * inside)) * sqrt(max(0.0, 1.0 - cap * cap));
    vec3 axis = a + ba * inside;
    vec3 p = a + ba * s + (side * cos(turn) + vec3(0.0, 0.0, uS[i].x) * sin(turn)) * (r + 0.01);

    // Pull the dot onto the blended surface; dots buried inside another limb are hidden.
    const vec2 e = vec2(0.004, -0.004);
    vec3 n = vec3(0.0, 1.0, 0.0);
    float buried = 0.0;
    for (int k = 0; k < 2; k++) {
      float d1 = body(p + e.xyy), d2 = body(p + e.yyx), d3 = body(p + e.yxy), d4 = body(p + e.xxx);
      n = normalize(e.xyy * d1 + e.yyx * d2 + e.yxy * d3 + e.xxx * d4 + 1e-6);
      float d = (d1 + d2 + d3 + d4) * 0.25;
      if (k == 0) buried = step(d, -0.02);
      p -= n * d;
    }
    p = axis + (p - axis) * aDepth;

    // Speed trail: faint copies streaming off the back of the runner.
    float trail = 1.0;
    if (aTrail > 0.5) {
      p.x -= aTrail * (0.05 + 0.03 * aSeed);
      p.y += sin(uTime * 7.0 + aSeed * 40.0 + aTrail) * 0.012 * aTrail;
      trail = pow(0.4, aTrail);
    }

    float k = clamp((uAssemble - aSeed * 0.35) / 0.65, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    vec4 mv = modelViewMatrix * vec4(p + aScatter * (1.0 - k), 1.0);

    // Hover: an irregular gust lifts the dots near the pointer, each in its own direction,
    // and they settle back as soon as it passes.
    vec4 clip = projectionMatrix * mv;
    vec2 off = clip.xy / clip.w - uPointer;
    off.x *= uAspect;
    float clump = 0.45 + 1.1 * hash(floor(p * 14.0) + floor(uTime * 3.0));
    float gust = uHover * exp(-dot(off, off) / (0.014 * clump));
    vec3 blow = vec3(sin(aSeed * 91.0 + uTime * 3.1), cos(aSeed * 57.0 + uTime * 2.6), sin(aSeed * 33.0 + uTime * 2.2));
    mv.xyz += (blow * 0.75 + vec3(uWind * 1.6, 0.0) + vec3(-0.35, 0.2, 0.0)) * gust * 0.1;
    gl_Position = projectionMatrix * mv;

    float rim = 1.0 - abs(dot(normalize(normalMatrix * n), normalize(-mv.xyz)));
    float behind = clamp(1.0 - (-mv.z - uCenter) * 2.2, 0.3, 1.0);
    float show = (1.0 - buried) * k * trail;
    gl_PointSize = show > 0.0 ? uSize * uScale / -mv.z * (1.0 + gust * 0.6) * (aTrail > 0.5 ? 0.8 : 1.0) : 0.0;
    vAlpha = show * behind * (0.75 + 1.4 * pow(rim, 1.5)) * (0.6 + 0.4 * fract(aSeed * 13.7));
    vColor = mix(uLow, uHigh, smoothstep(0.1, 1.75, p.y) * 0.7 + rim * 0.3) + gust * 0.5;
  }`;

const FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, r) * vAlpha);
  }`;

export function build(THREE, scene, { hue, still }) {
  // Share the dots between limbs by surface area.
  const shape = pose(0);
  const area = shape.map(({ a, b, r0, r1, zs }) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const r = (r0 + r1) / 2;
    return (len + r) * TAU * r * (1 + zs) / 2;
  });
  const total = area.reduce((s, v) => s + v, 0);
  const n = matchMedia('(max-width: 700px)').matches ? 8000 : 14000;
  const part = [];
  shape.forEach((_, j) => {
    const count = j === shape.length - 1 ? n - part.length : Math.round((area[j] / total) * n);
    for (let q = 0; q < count; q++) part.push(j);
  });

  const columns = { aPart: [], aAlong: [], aAngle: [], aDepth: [], aSeed: [], aTrail: [], aScatter: [] };
  const add = (j, along, angle, depth, seed, trail, spread) => {
    columns.aPart.push(j);
    columns.aAlong.push(along);
    columns.aAngle.push(angle);
    columns.aDepth.push(depth);
    columns.aSeed.push(seed);
    columns.aTrail.push(trail);
    columns.aScatter.push(...spread);
  };
  part.forEach((j) => {
    const dot = [j, Math.random(), Math.random() * TAU, 0.82 + 0.18 * Math.sqrt(Math.random()), Math.random()];
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.12 + Math.random() * 0.3);
    add(...dot, 0, v.toArray());
    // Trails come mostly off the back half of the body.
    if (Math.random() < 0.28) for (let t = 1; t <= TRAILS; t++) add(...dot, t, v.toArray());
  });
  const geometry = new THREE.BufferGeometry();
  // three.js needs a position attribute to count the dots; the shader works out the real positions.
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(columns.aPart.length * 3), 3));
  for (const [name, values] of Object.entries(columns)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, name === 'aScatter' ? 3 : 1));

  const count = shape.length;
  const uniforms = {
    uA: { value: Array.from({ length: count }, () => new THREE.Vector4()) },
    uB: { value: Array.from({ length: count }, () => new THREE.Vector4()) },
    uS: { value: Array.from({ length: count }, () => new THREE.Vector2()) },
    uTime: { value: 0 },
    uSize: { value: 0.0125 },
    uScale: { value: 800 },
    uAssemble: { value: 0 },
    uHover: { value: 0 },
    uAspect: { value: 1 },
    uCenter: { value: 3 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uWind: { value: new THREE.Vector2() },
    uLow: { value: new THREE.Color(hue).lerp(new THREE.Color('#ffffff'), 0.25) },
    uHigh: { value: new THREE.Color(hue).lerp(new THREE.Color('#ffffff'), 0.8) },
  };
  const figure = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({ uniforms, vertexShader: vertex(count), fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  figure.frustumCulled = false;
  scene.add(figure);

  const write = (phase) => {
    pose(phase).forEach(({ a, b, r0, r1, zs, bulge }, j) => {
      uniforms.uA.value[j].set(...a, r0);
      uniforms.uB.value[j].set(...b, r1);
      uniforms.uS.value[j].set(zs, bulge);
    });
  };

  // A lit running lane whose markings slide back at running speed.
  const lane = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 0.9),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(hue) } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
        void main() {
          float ends = smoothstep(0.0, 0.32, vUv.x) * smoothstep(1.0, 0.68, vUv.x);
          float rails = exp(-pow((vUv.y - 0.06) * 70.0, 2.0)) + exp(-pow((vUv.y - 0.94) * 70.0, 2.0));
          float dash = step(0.55, fract(vUv.x * 14.0 + uTime * 4.7)) * exp(-pow((vUv.y - 0.5) * 30.0, 2.0));
          float a = (rails * 0.8 + dash * 0.45 + 0.05) * ends;
          gl_FragColor = vec4(uColor * a, a);
        }`,
    }),
  );
  lane.rotation.x = -Math.PI / 2;
  lane.position.y = 0.004;
  scene.add(lane);
  const blob = shadowBlob(THREE, 1.4, 0.5, 0.8);
  blob.position.y = 0.006;
  scene.add(blob);

  let phase = 0.6;
  let hover = 0;
  const last = new THREE.Vector2(9, 9);
  const centre = new THREE.Vector3();
  write(phase);

  return {
    shots: [
      orbit([0.12, 0.92, 0], 4.2, 0.38, 0.06),
      orbit([0.15, 0.2, 0], 1.5, 0.35, 0.14), // steps: the feet
      orbit([0, 0.95, 0], 5.3, 0, 0.1), // distance: the whole stride, side on
      orbit([0.14, 1.3, 0], 1.5, 0.8, 0.08), // calories: the chest
      orbit([0, 0.9, 0], 3.4, -0.85, 0.16), // walking: from behind
      orbit([0.1, 1.05, 0], 2.7, 1.2, -0.1), // running: low, head on
      orbit([0, 0.8, 0], 3.6, 0.3, 0.8), // pace: from above
    ],
    update(dt, time, { reveal, pointer, camera, height }) {
      if (!still) {
        phase += dt * TAU * CADENCE;
        write(phase);
      }
      const target = pointer.over || pointer.down ? 1 : 0;
      hover += (target - hover) * (1 - Math.exp(-dt * (target ? 10 : 6)));
      // The gust leans the way the pointer is moving.
      const wind = uniforms.uWind.value;
      if (last.x < 5) wind.lerp({ x: (pointer.x - last.x) / Math.max(dt, 1e-3) * 0.05, y: (pointer.y - last.y) / Math.max(dt, 1e-3) * 0.05 }, 0.15).clampScalar(-1, 1);
      last.set(pointer.x, pointer.y);
      uniforms.uTime.value = still ? 0 : time;
      uniforms.uHover.value = hover * (pointer.down ? 1.3 : 1);
      uniforms.uPointer.value.set(pointer.x, pointer.y);
      uniforms.uAspect.value = camera.aspect;
      uniforms.uScale.value = height / 2;
      uniforms.uAssemble.value = reveal;
      uniforms.uCenter.value = -centre.set(0, 1, 0).applyMatrix4(camera.matrixWorldInverse).z;
      lane.material.uniforms.uTime.value = still ? 0 : time;
      blob.scale.setScalar(0.9 + 0.1 * Math.cos(phase * 2));
    },
  };
}
