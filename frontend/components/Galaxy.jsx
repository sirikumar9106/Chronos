'use client';
import { useEffect, useRef } from 'react';
import { CONSTELLATIONS } from '../lib/stars';

// Space is bent around the clock. Gas, stars and trails all use the same ripple, so they move as one fabric.
const SHARED = `
precision highp float;
uniform vec2 uView, uCenter, uLean;
uniform float uTime, uSpan, uHole, uRush;
// Every few seconds a faint ring passes outwards through space. l is the distance from the clock in clock radii.
float ripple(float l) {
  float wave = fract(uTime / 8.0);
  float d = l - 0.8 - wave * 4.2;
  return sin(d * 7.0) * exp(-d * d * 5.0) * 0.055 * (1.0 - wave);
}
`;

const GAS = `${SHARED}
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);
  vec2 v = (px - uCenter) / uHole;
  float l = length(v) + 0.0001;
  // Near the clock the view is twisted and pulled in, the way light bends around something heavy.
  float bend = 1.0 / (1.0 + l * l * 0.55);
  float a = bend * 2.4 + uTime * 0.006;
  v *= (1.0 - 0.45 * bend + ripple(l)) / (1.0 + uRush * 0.8);
  v = mat2(cos(a), sin(a), -sin(a), cos(a)) * v;
  vec2 p = v * uHole / uSpan + uLean * 0.012 + vec2(4.0, 1.7);

  vec2 q = vec2(cloud(p * 1.7), cloud(p * 1.7 + 5.2));
  float n = cloud(p * 2.3 + q * 1.7 + uTime * 0.004);
  float fine = cloud(p * 8.0 + q * 3.0);
  // Four muted colours of real nebulae. The regions overlap widely, so there is never an edge between two of them.
  float one = cloud(p * 1.15 + q * 0.5 + 11.0);
  float two = cloud(p * 1.3 - q * 0.6 + 27.0);
  vec3 tint = mix(vec3(0.15, 0.22, 0.40), vec3(0.08, 0.33, 0.35), smoothstep(0.34, 0.62, one));
  tint = mix(tint, vec3(0.45, 0.19, 0.25), smoothstep(0.42, 0.68, two));
  tint = mix(tint, vec3(0.50, 0.31, 0.17), smoothstep(0.46, 0.74, n) * smoothstep(0.64, 0.36, one));
  float gas = pow(smoothstep(0.24, 0.84, n), 1.35) * (0.55 + 0.9 * fine);
  gas *= 1.0 - 0.55 * smoothstep(0.5, 0.72, cloud(p * 4.2 + q * 2.4 + 40.0)); // lanes of dark dust
  vec3 col = vec3(0.008, 0.010, 0.016) + tint * (gas * 2.5 + 0.07);
  col = 1.0 - exp(-col * 1.05); // bright knots stay soft
  col *= mix(0.22, 1.0, smoothstep(0.7, 2.3, l)); // calmer behind the clock
  gl_FragColor = vec4(col + (hash(px) - 0.5) / 255.0, 1.0);
}`;

// Real star colours, from hot blue-white through yellow to cool red.
const STARLIGHT = `
vec3 starlight(float t) {
  vec3 c = mix(vec3(0.66, 0.79, 1.0), vec3(1.0, 0.98, 0.95), smoothstep(0.2, 0.42, t));
  c = mix(c, vec3(1.0, 0.87, 0.62), smoothstep(0.55, 0.72, t));
  c = mix(c, vec3(1.0, 0.68, 0.42), smoothstep(0.78, 0.88, t));
  return mix(c, vec3(1.0, 0.46, 0.36), smoothstep(0.93, 0.98, t));
}`;

const STAR_VERTEX = `${SHARED}${STARLIGHT}
attribute vec4 aStar; // place on screen (0 to 1), size, seed
uniform float uScale, uOpen;
varying vec4 vColor;
varying float vSharp;
void main() {
  vec2 px = (aStar.xy - 0.5) * uView * (1.06 + uRush * (0.4 + aStar.w)) * mix(0.7, 1.0, uOpen) + uView * 0.5 - uLean * 16.0 * uScale * aStar.w;
  vec2 v = px - uCenter;
  float l = length(v) / uHole + 0.0001;
  px += v / l * (0.3 * exp(-l * 0.9) + ripple(l) * 1.4);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.5 + 2.0 * aStar.w) + aStar.w * 90.0);
  vSharp = step(2.6, aStar.z);
  vColor = vec4(starlight(fract(aStar.w * 37.0)), twinkle * uOpen * mix(0.15 + 0.6 * aStar.w * aStar.w, 0.9, vSharp) * smoothstep(0.9, 1.5, l));
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
  gl_PointSize = aStar.z * uScale * (1.0 + 2.2 * vSharp);
}`;

// Around the clock the stars are drawn the way a camera left open all night sees them: time, as arcs.
const TRAIL_VERTEX = `${SHARED}${STARLIGHT}
attribute vec4 aArc; // radius, angle, length, seed
attribute float aAlong;
uniform float uScale, uOpen;
varying vec4 vColor;
void main() {
  float l = aArc.x + ripple(aArc.x) * 1.4;
  float a = aArc.y + uTime * 0.02 - aAlong * aArc.z * uOpen;
  vec2 px = uCenter + vec2(cos(a), sin(a)) * l * uHole * (1.0 + uRush) - uLean * 6.0 * uScale;
  float fade = smoothstep(1.06, 1.3, aArc.x) * (1.0 - smoothstep(1.7, 3.3, aArc.x));
  fade *= 1.0 - smoothstep(0.95, 1.15, sin(a) * l) * smoothstep(1.7, 1.2, abs(cos(a) * l)); // keep the text under the clock clear
  vColor = vec4(starlight(fract(aArc.w * 37.0)), fade * pow(1.0 - aAlong, 1.4) * (0.28 + 0.7 * aArc.w * aArc.w) * uOpen);
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`;
const TRAIL_FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() { gl_FragColor = vec4(vColor.rgb * vColor.a, 0.0); }`;

const STAR_FRAGMENT = `
precision mediump float;
varying vec4 vColor;
varying float vSharp;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p);
  float soft = smoothstep(1.0, 0.0, d);
  // The few big stars get a tight core with a soft four-point flare.
  float flare = smoothstep(0.26, 0.0, d) + 0.5 * soft * (smoothstep(0.07, 0.0, abs(p.x)) + smoothstep(0.07, 0.0, abs(p.y))) + 0.12 * soft * soft;
  float a = vColor.a * mix(soft, flare, vSharp);
  gl_FragColor = vec4(vColor.rgb * a, 0.0);
}`;

const NAMES = ['uView', 'uCenter', 'uLean', 'uTime', 'uSpan', 'uHole', 'uRush', 'uScale', 'uOpen'];

const compile = (gl, vertex, fragment) => {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  return { program, at: Object.fromEntries(NAMES.map((name) => [name, gl.getUniformLocation(program, name)])) };
};

const attribute = (gl, program, name, size, data) => {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, name);
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
};

// The star canvas holds two programs, so their attributes are set again before each is drawn.
const layer = (gl, program, attributes, mode, count) => {
  const buffers = attributes.map(([name, size, data]) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { at: gl.getAttribLocation(program, name), size, buffer };
  });
  return () => {
    for (const { at, size, buffer } of buffers) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    }
    gl.drawArrays(mode, 0, count);
    for (const { at } of buffers) gl.disableVertexAttribArray(at);
  };
};

// The sky behind the home page. While a card opens, `paused` makes the view rush into it, then drawing stops.
export default function Galaxy({ paused }) {
  const gasRef = useRef(null);
  const starRef = useRef(null);
  const hold = useRef(paused);
  hold.current = paused;

  useEffect(() => {
    const options = { powerPreference: 'high-performance', antialias: false };
    const gas = gasRef.current.getContext('webgl', options);
    const sky = starRef.current.getContext('webgl', options);
    if (!gas || !sky) return; // the plain dark background stays visible
    const gasProgram = compile(gas, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }', GAS);
    const skyProgram = compile(sky, STAR_VERTEX, STAR_FRAGMENT);
    const trailProgram = compile(sky, TRAIL_VERTEX, TRAIL_FRAGMENT);
    if (!gasProgram || !skyProgram || !trailProgram) return;
    attribute(gas, gasProgram.program, 'p', 2, new Float32Array([-1, -1, 3, -1, -1, 3]));

    const small = innerWidth < 700;
    const count = small ? 1600 : 5200;
    const stars = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      stars.set([Math.random(), Math.random(), 1.2 + 1.1 * Math.random() ** 6 + (Math.random() < 0.009 ? 2 + 2 * Math.random() : 0), Math.random()], i * 4);
    }
    const drawStars = layer(sky, skyProgram.program, [['aStar', 4, stars]], sky.POINTS, count);

    const trails = small ? 260 : 620;
    const STEPS = 18;
    const vertices = trails * STEPS * 2;
    const arcs = new Float32Array(vertices * 4);
    const along = new Float32Array(vertices);
    for (let i = 0; i < trails; i++) {
      const arc = [1.06 + 2.2 * Math.random() ** 1.3, Math.random() * 6.283, 0.25 + 0.75 * Math.random(), Math.random()];
      for (let j = 0; j < STEPS * 2; j++) {
        arcs.set(arc, (i * STEPS * 2 + j) * 4);
        along[i * STEPS * 2 + j] = ((j + 1) >> 1) / STEPS;
      }
    }
    const drawTrails = layer(sky, trailProgram.program, [['aArc', 4, arcs], ['aAlong', 1, along]], sky.LINES, vertices);
    sky.enable(sky.BLEND);
    sky.blendFunc(sky.ONE, sky.ONE);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aim = [0, 0];
    const lean = [0, 0];
    const move = (e) => {
      aim[0] = (e.clientX / innerWidth) * 2 - 1;
      aim[1] = (e.clientY / innerHeight) * 2 - 1;
    };
    if (!still) addEventListener('pointermove', move, { passive: true });

    const resize = (canvas, gl, scale) => {
      const w = Math.ceil(innerWidth * scale);
      const h = Math.ceil(canvas.clientHeight * scale);
      if (canvas.width === w && canvas.height === h) return false;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      return true;
    };
    let frame;
    let last = 0;
    let time = 40;
    let opened = still ? 1 : 0;
    let rush = 0;
    let center = [innerWidth / 2, innerHeight * 0.36, 200];
    const draw = (ms) => {
      if (!still) frame = requestAnimationFrame(draw);
      const dt = Math.min((ms - last) / 1000, 0.05);
      last = ms;
      rush += ((hold.current ? 1 : 0) - rush) * (1 - Math.exp(-dt * (hold.current ? 2.4 : 3.2)));
      if (rush > 0.96) return; // a room covers the whole screen
      time += dt;
      opened = Math.min(1, opened + dt / 1.6);
      const k = 1 - Math.exp(-dt * 2.5);
      lean[0] += (aim[0] - lean[0]) * k;
      lean[1] += (aim[1] - lean[1]) * k;
      const scale = Math.min(devicePixelRatio, 2);
      // Gas is soft, so half the resolution looks the same and costs far less.
      const gasResized = resize(gasRef.current, gas, 1 / 2);
      if (resize(starRef.current, sky, scale) || gasResized) {
        const dial = document.querySelector('.dial');
        if (dial && !hold.current) {
          const box = dial.getBoundingClientRect();
          center = [box.left + box.width / 2, box.top + scrollY + box.height * 0.42, box.width * 0.325];
        }
      }
      const height = starRef.current.clientHeight;
      const open = 1 - (1 - opened) ** 3;
      sky.clear(sky.COLOR_BUFFER_BIT);
      for (const [gl, { program, at }, s, paint] of [
        [gas, gasProgram, 1 / 2, () => gas.drawArrays(gas.TRIANGLES, 0, 3)],
        [sky, skyProgram, scale, drawStars],
        [sky, trailProgram, scale, drawTrails],
      ]) {
        gl.useProgram(program);
        gl.uniform2f(at.uView, innerWidth * s, height * s);
        gl.uniform2f(at.uCenter, center[0] * s, center[1] * s);
        gl.uniform2f(at.uLean, lean[0], lean[1]);
        gl.uniform1f(at.uTime, time);
        gl.uniform1f(at.uSpan, Math.max(innerWidth * 0.58, height * 0.58) * s);
        gl.uniform1f(at.uHole, center[2] * s);
        gl.uniform1f(at.uRush, rush * 1.6);
        gl.uniform1f(at.uScale, s);
        gl.uniform1f(at.uOpen, open);
        paint();
      }
    };
    frame = requestAnimationFrame(draw);
    if (still) addEventListener('resize', draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', move);
      removeEventListener('resize', draw);
    };
  }, []);

  return (
    <div className="galaxy" data-rush={paused ? 'in' : undefined} aria-hidden="true">
      <canvas ref={gasRef} />
      <canvas ref={starRef} />
      {CONSTELLATIONS.map(({ name, stars, lines }, n) => (
        <svg key={name} viewBox="-6 -6 112 112" className={`constellation ${name}`} style={{ '--n': n }}>
          {lines.map(([a, b], i) => (
            <line key={i} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y} pathLength="1" style={{ '--i': i }} />
          ))}
          {stars.map(({ x, y, r, color }, i) => (
            <g key={i} style={{ '--i': i }} fill={color}>
              <circle cx={x} cy={y} r={r * 2.6} className="halo" />
              <circle cx={x} cy={y} r={r} />
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}
