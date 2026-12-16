'use client';
import { useEffect, useRef } from 'react';
import { BLOCKS, DOMAINS } from '../lib/data';

// Tilt of the ring in degrees and viewing distance in ring widths. Dial.jsx gives its clickable arcs the same values.
export const TILT = 57;
export const DISTANCE = 2.6;
const SPREAD = 1.5; // the canvas is this much larger than the dial, so light can rise past its edges

const VERTEX = `
attribute vec4 aRand;
attribute vec2 aKind;
uniform float uTime, uNow, uBuild, uSize, uDot, uHover, uTilt, uTurn;
uniform vec2 uPointer, uWind;
uniform vec3 uBlock[4], uHue[4];
varying vec4 vColor;
const float TAU = 6.2831853;

void main() {
  // Dots drift clockwise around the 24 hour ring and rise out of it. One in thirty forms the beam at the current time.
  float beam = step(0.967, aKind.x);
  float day = mix(fract(aRand.x + uTime * (0.0015 + 0.004 * aRand.w)), uNow + pow(abs(aRand.x - 0.5) * 2.0, 4.0) * sign(aRand.x - 0.5) * 0.012, beam);
  float rise = fract(aRand.y + uTime * (0.03 + 0.07 * aRand.w));

  // Hours still to come stand tall; hours already spent have burnt down to embers.
  float ahead = smoothstep(uNow - 0.004, uNow + 0.004, day);
  float wave = 0.62 + 0.24 * sin(day * TAU * 5.0 + uTime * 0.6) + 0.14 * sin(day * TAU * 11.0 - uTime * 0.9);
  float tall = mix(0.035, 0.27 * wave, ahead);
  vec3 color = mix(vec3(0.42, 0.3, 0.62), mix(vec3(0.08, 0.3, 0.95), vec3(0.12, 0.8, 0.95), 0.5 + 0.5 * sin(day * TAU + 1.0)), ahead);
  float bright = mix(0.22, 0.5, ahead);
  for (int i = 0; i < 4; i++) {
    float inside = smoothstep(uBlock[i].x - 0.003, uBlock[i].x + 0.003, day) * (1.0 - smoothstep(uBlock[i].y - 0.003, uBlock[i].y + 0.003, day));
    // Squaring the hue keeps it saturated where many dots add up.
    color = mix(color, uHue[i] * uHue[i] * 1.15, inside);
    tall += inside * (0.05 + 0.16 * uBlock[i].z);
    bright += inside * (0.3 + 0.5 * uBlock[i].z);
  }
  tall = mix(tall, 0.46, beam);
  color = mix(color, vec3(1.0, 0.86, 0.62), beam);
  bright = mix(bright, 0.5, beam);

  // A third of the dots stay low as the solid rim, the rest make the curtain of light.
  float rim = step(aKind.y, 0.34) * (1.0 - beam);
  float height = rise * tall * (1.0 - 0.93 * rim);
  float angle = day * TAU - TAU / 4.0;
  float band = (aRand.z - 0.5) * mix(0.02 + 0.05 * rise, 0.092, rim);
  band = mix(band, pow(abs(aRand.z - 0.5) * 2.0, 4.0) * sign(aRand.z - 0.5) * 0.03, beam);
  float radius = 0.4154 + band;
  vec3 p = vec3(cos(angle) * radius, sin(angle) * radius, height);

  // Opening: a loose spiral of dust winds itself into the ring.
  float settle = clamp(uBuild * 1.7 - aRand.w * 0.7, 0.0, 1.0);
  settle = 1.0 - pow(1.0 - settle, 3.0);
  float loose = angle + (1.0 - settle) * (2.4 + aRand.z * 2.0);
  vec3 dust = vec3(cos(loose), sin(loose), 0.0) * (0.12 + 0.75 * aRand.y) + vec3(0.0, 0.0, (aRand.z - 0.35) * 0.7);
  p = mix(dust, p, settle);

  // The same rotation and perspective CSS applies to the arcs in Dial.jsx, so both line up. y points down.
  float ct = cos(uTilt), st = sin(uTilt), cu = cos(uTurn), su = sin(uTurn);
  p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
  p = vec3(p.x * cu + p.z * su, p.y, -p.x * su + p.z * cu);
  float near = ${DISTANCE.toFixed(1)} / (${DISTANCE.toFixed(1)} - p.z);
  vec2 at = p.xy * near;

  // Pointer: an uneven gust, each dot blown its own way.
  vec2 off = at - uPointer;
  float gust = uHover * exp(-dot(off, off) / (0.006 * (0.4 + 1.3 * aRand.w)));
  at += gust * 0.07 * (vec2(sin(aRand.x * 91.0 + uTime * 2.7), cos(aRand.y * 57.0 + uTime * 2.2)) + uWind + vec2(0.0, -0.5));

  gl_Position = vec4(at.x * 2.0 / ${SPREAD.toFixed(1)}, -at.y * 2.0 / ${SPREAD.toFixed(1)}, 0.0, 1.0);
  gl_PointSize = uDot * near * near * (0.65 + 0.9 * aRand.w) * (1.0 + 0.5 * beam);
  float fade = mix(smoothstep(0.0, 0.06, rise) * pow(1.0 - rise, 1.5), 0.5, rim);
  float depth = 0.62 + 0.75 * smoothstep(-0.36, 0.36, p.z);
  vColor = vec4(color, bright * fade * depth * smoothstep(0.0, 0.25, uBuild));
}`;

const FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = vColor.a * smoothstep(1.0, 0.1, d);
  gl_FragColor = vec4(vColor.rgb * a, 0.0);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const HUES = new Float32Array(BLOCKS.flatMap((b) => rgb(DOMAINS.find((d) => d.id === b.id).color)));

// `now` is how much of the day has passed (0 to 1). `hot` is a ref to the id of the tracker under the pointer.
// `svg` is the overlay of clickable arcs, tilted along with the ring.
export default function Crown({ now, paused, hot, svg }) {
  const ref = useRef(null);
  const live = useRef({});
  live.current.now = now;
  live.current.paused = paused;

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { powerPreference: 'high-performance', antialias: false });
    if (!gl) {
      canvas.dataset.off = ''; // the arcs show as a plain ring instead
      return;
    }
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.off = '';
      return;
    }
    gl.useProgram(program);
    const count = innerWidth < 700 ? 18000 : 44000;
    for (const [name, size] of [['aRand', 4], ['aKind', 2]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * size }, Math.random), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const u = (name) => gl.getUniformLocation(program, name);
    const at = Object.fromEntries(['uTime', 'uNow', 'uBuild', 'uDot', 'uHover', 'uTilt', 'uTurn', 'uPointer', 'uWind', 'uBlock', 'uHue'].map((n) => [n, u(n)]));
    gl.uniform3fv(at.uHue, HUES);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const blocks = new Float32Array(BLOCKS.flatMap((b) => [b.from / 24, b.to / 24, 0]));
    const aim = { x: 0, y: 0, tilt: 0, turn: 0, over: 0 };
    const eased = { tilt: 0, turn: 0, over: 0, wx: 0, wy: 0 };
    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width - 0.5) * SPREAD;
      const y = ((e.clientY - box.top) / box.height - 0.5) * SPREAD;
      eased.wx = Math.max(-1.5, Math.min(1.5, eased.wx + (x - aim.x) * 12));
      eased.wy = Math.max(-1.5, Math.min(1.5, eased.wy + (y - aim.y) * 12));
      aim.x = x;
      aim.y = y;
      aim.over = Math.abs(x) < SPREAD / 2 && Math.abs(y) < SPREAD / 2 ? 1 : 0;
      aim.turn = (e.clientX / innerWidth - 0.5) * 16;
      aim.tilt = (0.5 - e.clientY / innerHeight) * 12;
    };
    const leave = () => { aim.over = 0; };
    if (!still) {
      addEventListener('pointermove', move, { passive: true });
      addEventListener('pointerup', leave);
      document.documentElement.addEventListener('pointerleave', leave);
    }

    let frame;
    let last = 0;
    let built = 0;
    const draw = (ms) => {
      frame = requestAnimationFrame(draw);
      const { now: day, paused: hold } = live.current;
      if (hold || day == null) return;
      if (still && ms - last < 1000) return; // reduced motion: only the clock moves
      const dt = Math.min((ms - last) / 1000, 0.05);
      last = ms;
      const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
      if (canvas.width !== size) {
        canvas.width = size;
        canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      const k = 1 - Math.exp(-dt * 5);
      eased.tilt += (aim.tilt - eased.tilt) * k;
      eased.turn += (aim.turn - eased.turn) * k;
      eased.over += (aim.over - eased.over) * k;
      eased.wx *= 1 - k;
      eased.wy *= 1 - k;
      built = still ? 1 : Math.min(1, built + dt / 2.6);
      BLOCKS.forEach((b, i) => { blocks[i * 3 + 2] += ((hot.current === b.id ? 1 : 0) - blocks[i * 3 + 2]) * k; });
      const tilt = TILT + eased.tilt;
      if (svg.current) svg.current.style.transform = `perspective(${DISTANCE * svg.current.clientWidth}px) rotateY(${eased.turn}deg) rotateX(${tilt}deg)`;
      gl.uniform1f(at.uTime, still ? 20 : ms / 1000);
      gl.uniform1f(at.uNow, day);
      gl.uniform1f(at.uBuild, built);
      gl.uniform1f(at.uDot, (size / SPREAD) * 0.0046);
      gl.uniform1f(at.uHover, eased.over);
      gl.uniform1f(at.uTilt, (tilt * Math.PI) / 180);
      gl.uniform1f(at.uTurn, (eased.turn * Math.PI) / 180);
      gl.uniform2f(at.uPointer, aim.x, aim.y);
      gl.uniform2f(at.uWind, eased.wx, eased.wy);
      gl.uniform3fv(at.uBlock, blocks);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, [hot, svg]);

  return <canvas ref={ref} className="crown" aria-hidden="true" />;
}
