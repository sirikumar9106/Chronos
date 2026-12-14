'use client';
import { useEffect, useRef } from 'react';
import { useIsPresent } from 'motion/react';
import { pose } from '../lib/runner';

const smooth = (v) => v * v * (3 - 2 * v);

export default function Runner() {
  const ref = useRef(null);
  const present = useRef(true);
  const replay = useRef(false);
  present.current = useIsPresent();

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Each dot keeps a fixed place on one body part, which keeps the silhouette calm.
    const shape = pose(0);
    const parts = [...shape.far, ...shape.near];
    const weight = parts.map(([a, b, r]) => (Math.hypot(b[0] - a[0], b[1] - a[1]) + r * 2) * r);
    const total = weight.reduce((s, w) => s + w, 0);
    const dots = [];
    parts.forEach((_, part) => {
      for (let i = 0; i < Math.round((weight[part] / total) * 2200); i++) {
        const angle = Math.random() * Math.PI * 2;
        const spread = Math.sqrt(Math.random());
        const cloud = Math.random() * Math.PI * 2;
        dots.push({
          part,
          far: part < shape.far.length,
          u: Math.random(),
          ox: Math.cos(angle) * spread,
          oy: Math.sin(angle) * spread,
          from: [Math.cos(cloud) * (1.1 + Math.random() * 0.5), Math.sin(cloud) * (1.1 + Math.random() * 0.5)],
          wait: Math.random() * 0.35,
        });
      }
    });

    let morph = still ? 1 : 0;
    let last = performance.now();
    let frame;
    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (replay.current) {
        replay.current = false;
        morph = 0;
      }
      // Forward when opening, the same path backwards when closing.
      morph = still ? 1 : Math.min(1, Math.max(0, morph + (present.current ? dt / 1.5 : -dt / 0.6)));

      const size = canvas.clientWidth;
      const ratio = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(size * ratio)) canvas.width = canvas.height = Math.round(size * ratio);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, size, size);

      const unit = size / 2.5;
      const phase = still ? 1 : (now / 1000) * 6;
      const { far, near } = pose(phase);
      const now_parts = [...far, ...near];
      const cx = size / 2 - unit * 0.05;
      const cy = size * 0.54;

      // Ground: a soft shadow and dashes that slide backwards to read as forward motion.
      const ground = cy + unit * 0.93;
      g.globalAlpha = 0.45 * morph;
      g.fillStyle = '#05021e';
      g.beginPath();
      g.ellipse(cx, ground, unit * 0.55, unit * 0.07, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ff6b8a';
      for (let i = 0; i < 6; i++) {
        const x = ((((i * size) / 6 - (still ? 0 : now * 0.22)) % size) + size) % size;
        g.globalAlpha = 0.5 * morph * Math.sin((x / size) * Math.PI);
        g.fillRect(x, ground + 6, size / 14, 2);
      }

      for (const d of dots) {
        const [a, b, r] = now_parts[d.part];
        const tx = a[0] + (b[0] - a[0]) * d.u + d.ox * r;
        const ty = a[1] + (b[1] - a[1]) * d.u + d.oy * r;
        const m = smooth(Math.min(1, Math.max(0, (morph - d.wait) / 0.65)));
        const x = cx + (d.from[0] + (tx - d.from[0]) * m) * unit;
        const y = cy + (d.from[1] + (ty - d.from[1]) * m) * unit;
        g.globalAlpha = (d.far ? 0.38 : 0.95) * Math.min(1, morph * 3);
        g.fillStyle = `hsl(${335 - (ty + 0.8) * 55} 95% ${d.far ? 62 : 72 - d.ox * 12}%)`;
        g.fillRect(x, y, 2.2, 2.2);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <button type="button" className="scene" aria-label="Running figure. Press to form it again." onClick={() => (replay.current = true)}>
      <canvas ref={ref} />
    </button>
  );
}
