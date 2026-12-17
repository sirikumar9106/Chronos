// Objects made of stardust for the cards. Every grain is a function of time that returns
// [x, y, z, nx, ny, nz, strength]: a place within about 1 of the centre (y up), which way its surface faces, and how bright.
import { pose } from './gait.js';

const TAU = Math.PI * 2;
const any = (from, to) => from + Math.random() * (to - from);
const still = (...grain) => () => grain;
const pick = (chances) => { // index chosen by weight
  let left = Math.random() * chances.reduce((a, b) => a + b);
  return chances.findIndex((c) => (left -= c) <= 0);
};

// A place on the edge of a rounded rectangle, with the direction it faces.
const border = (w, h, r) => {
  const sides = [2 * (w - r), 2 * (h - r), 2 * (w - r), 2 * (h - r), TAU * r];
  const side = pick(sides);
  if (side < 4) {
    const along = any(-1, 1);
    return side % 2 ? [(side - 2) * w, along * (h - r), side - 2, 0] : [along * (w - r), (side - 1) * h, 0, side - 1];
  }
  const a = any(0, TAU);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [Math.sign(c) * (w - r) + c * r, Math.sign(s) * (h - r) + s * r, c, s];
};

const phone = () => {
  const kind = pick([46, 12, 34, 5]);
  if (kind < 2) {
    const [x, y, nx, ny] = border(0.46, 0.94, 0.15);
    return still(x, y, kind ? any(-0.06, 0.06) : Math.random() < 0.65 ? 0.06 : -0.06, nx, ny, 0, 1);
  }
  if (kind === 2) { // rows of apps
    const [x, y] = border(0.075, 0.075, 0.03);
    return still(x + (Math.floor(any(0, 3)) - 1) * 0.25, y + 0.42 - Math.floor(any(0, 4)) * 0.27, 0.065, 1, 0, 0, 0.8);
  }
  const [x, y] = border(0.11, 0.03, 0.03);
  return still(x, y + 0.79, 0.065, 1, 0, 0, 0.9);
};

const dumbbell = () => {
  const a = any(0, TAU);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const kind = pick([14, 46, 26]);
  if (kind === 0) return still(any(-0.4, 0.4), c * 0.065, s * 0.065, 0, c, s, 1);
  const side = Math.random() < 0.5 ? -1 : 1;
  const [x, r, half] = [[0.47, 0.5, 0.07], [0.65, 0.4, 0.06], [0.8, 0.26, 0.05]][pick([5, 4, 2])];
  if (kind === 1) return still(side * x + (Math.random() < 0.5 ? -half : half), c * r, s * r, 0, c, s, 1); // the rims of the plates
  return still(side * x + any(-half, half), c * r, s * r, 0, c, s, 0.7);
};

const bowl = () => {
  const a = any(0, TAU);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const kind = pick([24, 40, 8, 14, 18]);
  if (kind === 0) return still(c * 0.86, -0.05, s * 0.86, c, 0, s, 1);
  if (kind === 1) {
    const down = any(0, 1.2);
    return still(c * Math.cos(down) * 0.86, -0.05 - Math.sin(down) * 0.68, s * Math.cos(down) * 0.86, c * Math.cos(down), -Math.sin(down), s * Math.cos(down), 0.85);
  }
  if (kind === 2) return still(c * 0.33, -0.74, s * 0.33, c, 0, s, 1);
  if (kind === 3) { // what is in it
    const r = Math.sqrt(Math.random()) * 0.74;
    return still(c * r, 0.02 + 0.16 * (1 - (r / 0.74) ** 2), s * r, 1, 0, 0, 0.5);
  }
  const [wisp, start, loose] = [Math.floor(any(0, 3)) - 1, Math.random(), any(-0.035, 0.035)];
  return (time) => {
    const rise = (start + time * 0.13) % 1;
    return [wisp * 0.3 + Math.sin(rise * 7 + wisp * 2 + time * 0.5) * 0.07 * (0.4 + rise) + loose * (1 + rise), 0.22 + rise * 0.72, 0, 1, 0, 0, 0.8 * Math.sin(Math.PI * rise)];
  };
};

const runner = () => {
  const shape = pose(0);
  const part = pick(shape.map(({ a, b, r0, r1 }) => Math.hypot(...a.map((v, i) => v - b[i])) * (r0 + r1) + 0.7 * r1 * r1 + 0.001));
  const { a, b, r1 } = shape[part];
  const cap = r1 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1); // a dome closes the far end, which also rounds off the head
  const [u, angle] = [any(0, 1 + cap), any(0, TAU)];
  const drift = Math.random() < 0.16 ? Math.random() ** 2 * 0.75 : 0; // dust left hanging behind
  return (time) => {
    const { a, b, r0, r1, zs, bulge } = bodyAt(time - drift * 0.12)[part];
    const d = [b[0] - a[0], b[1] - a[1]];
    const length = Math.hypot(...d) || 1;
    const r = u > 1 ? r1 * Math.sqrt(Math.max(0, 1 - ((u - 1) / cap) ** 2)) : (r0 + (r1 - r0) * u) * (1 + bulge * Math.sin(Math.PI * u));
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const n = [(-d[1] / length) * c, (d[0] / length) * c, s];
    return [(a[0] + d[0] * u + n[0] * r - drift) * 1.08, (a[1] + d[1] * u + n[1] * r - 0.86) * 1.08, (a[2] + (b[2] - a[2]) * Math.min(u, 1) + s * r * zs) * 1.08, ...n, drift ? 0.45 * (1 - drift) : 1];
  };
};
// Every grain of one frame asks for the same few poses, so they are kept until the time changes.
let poses = new Map();
let posed;
const bodyAt = (time) => {
  const phase = Math.round(time * 5.2 * 40) / 40;
  if (posed !== Math.floor(time * 4)) {
    posed = Math.floor(time * 4);
    poses = new Map();
  }
  if (!poses.has(phase)) poses.set(phase, pose(phase));
  return poses.get(phase);
};

const MAKE = { activity: phone, gym: dumbbell, calories: bowl, cardio: runner };
export const stardust = (id, count) => Array.from({ length: count }, MAKE[id]);
