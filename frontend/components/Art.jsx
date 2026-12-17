'use client';
import { useEffect, useRef } from 'react';
import { stardust } from '../lib/stardust';

// Resting angle of each object, as [turn, tilt, roll].
const POSE = { activity: [-0.45, 0.12, 0.1], cardio: [0.35, 0.05, 0], gym: [0.55, 0.25, 0.38], calories: [0, 0.42, 0] };

// What waits inside the room, made of stardust. It sways by itself and turns with the card.
export default function Art({ domain }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const card = canvas.closest('.card');
    const home = canvas.closest('.home');
    const g = canvas.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const grains = stardust(domain.id, 1300);
    const colors = ['#fff8ea', domain.color, domain.color, '#dfe8ff'];
    const [turn, tilt, roll] = POSE[domain.id];
    let yaw = turn;
    let frame;
    let last = 0;
    let turnTaken;
    // 60 pictures a second are plenty here, and the four cards take turns so no single frame draws them all
    const offset = Object.keys(POSE).indexOf(domain.id) * 4;
    const draw = (ms) => {
      frame = requestAnimationFrame(draw);
      if (home.inert) return; // a room is open, or the app is still opening
      const slot = Math.floor((ms + offset) / 16);
      if (slot === turnTaken) return;
      turnTaken = slot;
      const dt = Math.min((ms - last) / 1000, 0.05);
      last = ms;
      const time = still ? 1 : ms / 1000;
      const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
      if (canvas.width !== size) canvas.width = canvas.height = size;
      yaw += (turn + Math.sin(time * 0.55) * 0.3 + Number(card.style.getPropertyValue('--lx') || 0) * 0.6 - yaw) * (still ? 1 : 1 - Math.exp(-dt * 6));
      const [cy, sy, ct, st, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt), Math.cos(roll), Math.sin(roll)];
      const turned = (x, y, z) => {
        [x, y] = [x * cr - y * sr, x * sr + y * cr];
        [x, z] = [x * cy + z * sy, z * cy - x * sy];
        return [x, y * ct - z * st, z * ct + y * st];
      };
      g.clearRect(0, 0, size, size);
      g.globalCompositeOperation = 'lighter';
      colors.forEach((color, k) => {
        g.fillStyle = color;
        for (let i = k; i < grains.length; i += colors.length) {
          const [px, py, pz, nx, ny, nz, strength] = grains[i](time);
          const [x, y, z] = turned(px, py, pz);
          const facing = Math.abs(turned(nx, ny, nz)[2]);
          const near = 4 / (4 - z);
          const dot = (size / 130) * near * (i % 11 ? 1.05 : 1.8);
          // edges glow and surfaces facing us stay faint, so the shape reads as a thin shell of light
          g.globalAlpha = Math.min(1, strength * (0.28 + 0.72 * (1 - facing) ** 1.5) * (0.65 + 0.35 * z) * (i % 5 ? 1 : 0.7 + 0.3 * Math.sin(time * 2 + i)));
          g.fillRect(size / 2 + x * near * size * 0.4 - dot / 2, size / 2 - y * near * size * 0.4 - dot / 2, dot, dot);
        }
      });
      if (still) cancelAnimationFrame(frame);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [domain]);

  return <canvas ref={ref} className="art" aria-hidden="true" />;
}
