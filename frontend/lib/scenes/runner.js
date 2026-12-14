import { pose } from '../gait';
import { orbit, shadowBlob } from './shapes';

const TAU = Math.PI * 2;
const CADENCE = 1.42; // strides per second
const CAP = 0.1; // share of a part's length that rounds off each end

const VERTEX = `
  uniform float uTime, uSize, uScale, uAssemble, uHover, uAspect, uCenter;
  uniform vec2 uPointer;
  uniform vec3 uLow, uHigh;
  attribute vec3 aScatter;
  attribute float aSeed;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float k = clamp((uAssemble - aSeed * 0.35) / 0.65, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    vec4 mv = modelViewMatrix * vec4(position + aScatter * (1.0 - k), 1.0);
    vec4 clip = projectionMatrix * mv;

    // Only the dots near the pointer move, pushed a little outwards. They settle as soon as it moves on.
    vec2 d = clip.xy / clip.w - uPointer;
    d.x *= uAspect;
    float near = uHover * exp(-dot(d, d) / 0.0045);
    vec2 push = normalize(d + 1e-5) * 0.038 + vec2(sin(aSeed * 91.0 + uTime * 9.0), cos(aSeed * 57.0 + uTime * 8.0)) * 0.01;
    push.x /= uAspect;
    clip.xy += push * near * clip.w;
    gl_Position = clip;

    gl_PointSize = uSize * uScale / -mv.z * (1.0 + near * 0.9);
    // Dots on the outline glow brighter than those facing the camera, like light catching an edge.
    float rim = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
    float behind = clamp(1.0 - (-mv.z - uCenter) * 2.2, 0.3, 1.0);
    vAlpha = k * behind * (0.6 + 1.3 * pow(rim, 1.4)) * (0.6 + 0.4 * fract(aSeed * 13.7));
    vColor = mix(uLow, uHigh, smoothstep(0.1, 1.75, position.y) * 0.7 + rim * 0.3) + near * 0.6;
  }`;

const FRAGMENT = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.05, r) * vAlpha);
  }`;

export function build(THREE, scene, { hue, deep, still }) {
  // Spread the dots over the body by surface area, each fixed to one spot on one part.
  const shape = pose(0);
  const area = shape.map(({ a, b, r0, r1, zs }) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = (r0 + r1) / 2;
    return (len < 1e-6 ? 2 * r : len + r) * TAU * r * (1 + zs) / 2;
  });
  const total = area.reduce((s, v) => s + v, 0);
  const n = matchMedia('(max-width: 700px)').matches ? 7000 : 11000;
  const part = new Uint8Array(n);
  const along = new Float32Array(n);
  const cosA = new Float32Array(n);
  const sinA = new Float32Array(n);
  const depth = new Float32Array(n);
  let i = 0;
  shape.forEach((_, j) => {
    const count = j === shape.length - 1 ? n - i : Math.round((area[j] / total) * n);
    for (let q = 0; q < count && i < n; q++, i++) {
      const angle = Math.random() * TAU;
      part[i] = j;
      along[i] = Math.random();
      cosA[i] = Math.cos(angle);
      sinA[i] = Math.sin(angle);
      depth[i] = 0.8 + 0.2 * Math.sqrt(Math.random());
    }
  });

  const positions = new Float32Array(n * 3);
  const normals = new Float32Array(n * 3);
  const scatter = new Float32Array(n * 3);
  const seeds = new Float32Array(n);
  for (let p = 0; p < n; p++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.12 + Math.random() * 0.3);
    scatter.set([v.x, v.y, v.z], p * 3);
    seeds[p] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: 0.012 },
    uScale: { value: 800 },
    uAssemble: { value: 0 },
    uHover: { value: 0 },
    uAspect: { value: 1 },
    uCenter: { value: 3 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uLow: { value: new THREE.Color(hue).lerp(new THREE.Color('#ffffff'), 0.25) },
    uHigh: { value: new THREE.Color(hue).lerp(new THREE.Color('#ffffff'), 0.8) },
  };
  const figure = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  figure.frustumCulled = false;
  scene.add(figure);

  const write = (phase) => {
    const parts = pose(phase);
    for (let p = 0; p < n; p++) {
      const { a, b, r0, r1, zs, bulge } = parts[part[p]];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const dz = b[2] - a[2];
      const len = Math.hypot(dx, dy, dz);
      let x;
      let y;
      let z;
      let ox;
      let oy;
      let oz;
      if (len < 1e-6) {
        // the head
        const lat = Math.acos(1 - 2 * along[p]);
        const r = r0 * depth[p];
        ox = Math.sin(lat) * cosA[p];
        oy = Math.cos(lat);
        oz = Math.sin(lat) * sinA[p];
        x = a[0] + ox * r;
        y = a[1] + oy * r;
        z = a[2] + oz * r * zs;
      } else {
        const s = along[p] * (1 + 2 * CAP) - CAP;
        const inside = Math.min(1, Math.max(0, s));
        const cap = s < 0 ? s / CAP : s > 1 ? (s - 1) / CAP : 0;
        const r = (r0 + (r1 - r0) * inside) * (1 + bulge * Math.sin(Math.PI * inside)) * Math.sqrt(Math.max(0, 1 - cap * cap)) * depth[p];
        // Limbs move in the side plane, so one ring direction lies in that plane and the other points sideways.
        const nx = dy / len;
        const ny = -dx / len;
        ox = nx * cosA[p];
        oy = ny * cosA[p];
        oz = sinA[p] / zs;
        x = a[0] + dx * s + ox * r;
        y = a[1] + dy * s + oy * r;
        z = a[2] + dz * s + sinA[p] * r * zs;
      }
      positions[p * 3] = x;
      positions[p * 3 + 1] = y;
      positions[p * 3 + 2] = z;
      normals[p * 3] = ox;
      normals[p * 3 + 1] = oy;
      normals[p * 3 + 2] = oz;
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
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

  let phase = 0;
  let hover = 0;
  const centre = new THREE.Vector3();
  if (still) write(0.6);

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
      uniforms.uTime.value = time;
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
