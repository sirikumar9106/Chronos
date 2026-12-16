'use client';
import { useEffect, useRef } from 'react';

const FRAGMENT = `
precision mediump float;
uniform vec2 size;
uniform float t;
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = uv * vec2(size.x / size.y, 1.0) * 1.6;
  p += 0.45 * vec2(sin(p.y * 1.7 + t * 0.21), cos(p.x * 1.4 - t * 0.17));
  p += 0.30 * vec2(sin(p.y * 2.9 - t * 0.13), cos(p.x * 2.3 + t * 0.19));
  float a = 0.5 + 0.5 * sin(p.x * 1.8 + p.y + t * 0.16);
  float b = 0.5 + 0.5 * sin(p.y * 2.2 - p.x * 0.7 - t * 0.12);
  float c = 0.5 + 0.5 * sin((p.x + p.y) * 1.3 + t * 0.09);
  vec3 col = vec3(0.063, 0.047, 0.165);
  col = mix(col, vec3(0.30, 0.17, 0.78), a * a * 0.85);
  col = mix(col, vec3(0.05, 0.55, 0.62), pow(b, 3.0) * 0.6);
  col = mix(col, vec3(0.80, 0.22, 0.47), pow(c * (1.0 - a), 2.0) * 0.55);
  // Night at the edges, so the crown in the middle is the brightest thing on the page.
  vec2 d = (uv - vec2(0.5, 0.6)) * vec2(1.5, 1.9);
  col = mix(vec3(0.022, 0.016, 0.07), col, 0.1 + 0.5 * exp(-dot(d, d)));
  gl_FragColor = vec4(col, 1.0);
}`;

export default function Aurora({ paused }) {
  const ref = useRef(null);
  const hold = useRef(paused);
  hold.current = paused;

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl', { powerPreference: 'high-performance' });
    if (!gl) return; // the CSS gradient on body stays visible

    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, 'size');
    const time = gl.getUniformLocation(program, 't');

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame;
    const draw = (ms) => {
      // Soft gradients look the same at low resolution and cost far less battery.
      const w = Math.ceil(innerWidth / 3);
      const h = Math.ceil(innerHeight / 3);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      if (hold.current && ms > 0) {
        frame = requestAnimationFrame(draw);
        return;
      }
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, ms / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="aurora" aria-hidden="true" />;
}
