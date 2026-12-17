// The battered shape shared by the logo, the app icon and the big clock, so all three carry the same wounds.
// Angles are degrees on screen: 0 points right and they grow clockwise. One unit is roughly the radius of the dial.

export const random = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
// Straight lines between random heights (-0.5 to 0.5), one every `step`: edges come out torn, never wavy.
export const jag = (seed, x, step) => {
  const i = Math.floor(x / step);
  const f = x / step - i;
  return random(seed * 51 + i) * (1 - f) + random(seed * 51 + i + 1) * f - 0.5;
};

// The hull has snapped into three lengths, knocked out of line with each other. Clockwise from the lower lip of the C.
export const PIECES = [
  { from: 42, to: 132, push: 0, tilt: 0.02 },
  { from: 137, to: 222, push: 0.045, tilt: -0.03 },
  { from: 228, to: 318, push: -0.015, tilt: 0.045 },
];
export const SHARDS = [
  { from: 323, to: 329.5, push: 0.02 }, { from: 334, to: 338.5, push: 0.06 }, { from: 344, to: 346.5, push: 0.11 },
  { from: 31, to: 37.5, push: 0.03 }, { from: 22, to: 26, push: 0.07 }, { from: 14.5, to: 16.5, push: 0.12 },
];
// Damage to the rims: [angle, half width, depth, rim]. Rim 1 is the outside. A negative depth is metal bent out into a thorn.
const SCARS = [
  [60, 5, 0.13, 1], [100, 2.5, 0.08, 1], [157, 6, 0.16, 1], [197, 2.5, 0.09, 1], [250, 3.5, 0.1, 1], [283, 6, 0.17, 1],
  [51, 1.8, -0.1, 1], [109, 2.2, -0.09, 1], [148, 1.8, -0.12, 1], [178, 2, -0.1, 1], [210, 2, -0.15, 1], [238, 2, -0.1, 1], [273, 2, -0.14, 1], [304, 2, -0.12, 1],
  [80, 4, 0.08, 0], [170, 3, 0.05, 0], [190, 5, 0.09, 0], [266, 5, 0.08, 0], [308, 3, 0.07, 0],
];
// Asteroid strikes on the face of the metal: [angle, how far across, radius, depth].
export const CRATERS = [
  [52, 0.4, 0.05, 0.05], [71, 0.35, 0.035, 0.035], [92, 0.6, 0.06, 0.06], [112, 0.35, 0.04, 0.04], [126, 0.6, 0.03, 0.03], [150, 0.3, 0.045, 0.045],
  [170, 0.55, 0.07, 0.07], [187, 0.7, 0.03, 0.03], [205, 0.4, 0.05, 0.05], [235, 0.6, 0.035, 0.035], [254, 0.4, 0.065, 0.065], [273, 0.3, 0.03, 0.03], [290, 0.35, 0.05, 0.05], [311, 0.55, 0.035, 0.035],
];

// How far a rim has been bent from its true circle.
const damage = (p, degrees, side) => {
  const rough = p.rough ?? 1;
  let r = (jag(side + 1, degrees, 27) * 0.06 + jag(side + 3, degrees, 9) * 0.03 + jag(side + 5, degrees, 1.7) * 0.012) * rough;
  if (rough === 1) {
    for (const [angle, half, depth, which] of SCARS) {
      if (which === side) r += (side ? -1 : 1) * depth * Math.max(0, 1 - Math.abs(degrees - angle) / half);
    }
  }
  return r;
};

// A place on a piece: s runs along it and u across it, both 0 to 1. Returns [angle, radius].
export const place = (p, s, u) => {
  const length = p.to - p.from;
  const tear = (seed) => (length === 360 ? 0 : (jag(seed, u * 10, 2.3) + 0.5) * Math.min(5, length * 0.45));
  const degrees = p.from + tear(p.from) + (length - tear(p.from) - tear(p.to)) * s;
  const inner = p.inner ?? 1.18;
  // The damage fades towards the middle of the plate, which still shows the clean curve it was built with.
  const bent = damage(p, degrees, u > 0.5 ? 1 : 0) * Math.abs(2 * u - 1) ** 1.6;
  return [degrees, inner + ((p.outer ?? 1.47) - inner) * u + bent + (p.push ?? 0) + ((p.tilt ?? 0) * (degrees - (p.from + p.to) / 2)) / 45];
};
export const xy = ([degrees, r]) => [Math.cos((degrees * Math.PI) / 180) * r, Math.sin((degrees * Math.PI) / 180) * r];

// The outline of the part of a piece between u0 and u1 across it.
export const outline = (p, u0 = 0, u1 = 1) => {
  const steps = Math.max(3, Math.round((p.to - p.from) / 1.2));
  const along = (u) => Array.from({ length: steps + 1 }, (_, i) => xy(place(p, i / steps, u)));
  const across = (s) => [1, 2, 3, 4].map((i) => xy(place(p, s, u0 + ((u1 - u0) * i) / 5)));
  return [...along(u1), ...across(1).reverse(), ...along(u0).reverse(), ...across(0)];
};

// The clock's hands are metal needles that a thorny vine has grown around. y points up from the centre; all three clocks
// share these measures. A hand is { length, width, turns, seed }.
export const NEEDLES = {
  hour: { length: 0.66, width: 0.042, turns: 3.9, seed: 2 },
  minute: { length: 0.98, width: 0.031, turns: 5.6, seed: 5 },
  second: { length: 1.04, width: 0.013, turns: 5.4, seed: 9 },
};
// Half of the bare needle, from tail to tip, as [half width, y].
export const blade = ({ length, width }) => [[0, -0.27], [0.75, -0.2], [1, -0.03], [0.7, 0.55], [0, 1]].map(([x, y]) => [x * width, y * length]);

// Two stems wind up the needle in opposite directions. `at` gives the middle of the stem for t from 0 to 1, as [x, y, z].
// The thorns sit where a stem swings out to the side, as { t, size }, so they are always seen in profile.
export const vines = ({ length, width, turns, seed }) =>
  [[1, 0.5, 0], [-0.72, 0.34, 2.2]].map(([winding, thickness, phase], k) => {
    const thick = (t) => width * thickness * (1.15 - 0.75 * t) * (0.9 + 0.5 * random(seed + k * 40 + Math.floor(t * 23)) * 0.4);
    const angle = (t) => winding * turns * 2 * Math.PI * t + phase + seed;
    const at = (t) => {
      const r = width * (1 - 0.6 * t) + thick(t) * 0.6 + width * 0.55 * (jag(seed + 60 + k, t * 14, 1) + 0.5);
      return [Math.cos(angle(t)) * r, length * (-0.17 + (k ? 0.93 : 1.05) * t), Math.sin(angle(t)) * r];
    };
    const swings = Math.floor(Math.abs(winding) * turns * 2);
    const thorns = [];
    for (let i = 0; i < swings; i++) {
      const first = Math.ceil((winding > 0 ? phase + seed : -(phase + seed)) / Math.PI);
      const t = (((first + i) * Math.PI) - (winding > 0 ? 1 : -1) * (phase + seed)) / (Math.abs(winding) * turns * 2 * Math.PI);
      if (t > 0.04 && t < 0.95) thorns.push({ t: t + 0.012 * (random(seed + i + k * 9) - 0.5), size: width * (k ? 1.5 : 2.1) * (1.1 - 0.5 * t) * (0.75 + 0.5 * random(seed * 3 + i + k * 20)) });
    }
    return { at, thick, thorns };
  });
// A rose thorn seen from the side: a wide foot on the stem, narrowing to a tip that hooks back down.
export const THORN = [[-0.1, 0.5], [0.25, 0.33], [0.6, 0.1], [0.85, -0.14], [1, -0.42], [0.7, -0.26], [0.4, -0.22], [0.18, -0.3], [-0.1, -0.5]];
