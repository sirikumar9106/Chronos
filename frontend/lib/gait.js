// A running cycle in metres: x points forward, y up, z to the runner's left.
// Angles are measured from straight down, positive towards the front.
const at = (p, angle, length, z = p[2]) => [p[0] + Math.sin(angle) * length, p[1] - Math.cos(angle) * length, z];

// Each part is a tapered tube from a to b: radius r0 to r1, zs widens it sideways, bulge swells the middle.
// Neighbouring parts share their end radius, so joints blend instead of showing as balls.
const part = (a, b, r0, r1, zs = 1, bulge = 0) => ({ a, b, r0, r1, zs, bulge });

export function pose(phase) {
  const lean = 0.13;
  const up = Math.PI - lean;
  const pelvis = [0, 0.99 - 0.035 * Math.cos(2 * phase), 0];
  const waist = at(pelvis, up, 0.17);
  const chest = at(waist, up, 0.19);
  const neck = at(chest, up, 0.17);
  const chin = at(neck, up - 0.1, 0.08);
  const crown = at(chin, up - 0.25, 0.17);

  const leg = (p, side) => {
    const hip = [pelvis[0] - 0.01, pelvis[1] - 0.04, side * 0.09];
    const thigh = 0.22 + 0.62 * Math.sin(p);
    // The knee folds most just after the foot leaves the ground, and stays nearly straight on landing.
    const bend = 0.3 + 1.6 * Math.max(0, Math.cos(p + 0.55)) ** 1.5;
    const knee = at(hip, thigh, 0.45);
    const ankle = at(knee, thigh - bend, 0.44);
    const sole = thigh - bend + 1.62 - 0.45 * Math.max(0, -Math.sin(p));
    const heel = at(ankle, sole + Math.PI, 0.05);
    return [
      part(hip, knee, 0.092, 0.052, 1, 0.14),
      part(knee, ankle, 0.05, 0.03, 1, 0.3),
      part(heel, at(ankle, sole, 0.2), 0.036, 0.022, 1.3),
    ];
  };

  // Each arm swings against the leg on its own side, ending in a loose fist with a thumb.
  const arm = (p, side) => {
    const shoulder = [neck[0] - 0.03, neck[1] - 0.07, side * 0.19];
    const upper = -0.7 * Math.sin(p) - 0.1;
    const fore = upper + 1.45 - 0.25 * Math.sin(p);
    const elbow = at(shoulder, upper, 0.29);
    const wrist = at(elbow, fore, 0.25);
    const knuckles = at(wrist, fore + 0.15, 0.075);
    return [
      part([neck[0], neck[1] - 0.03, side * 0.05], shoulder, 0.06, 0.056, 1, 0.12),
      part(shoulder, elbow, 0.05, 0.036, 1, 0.18),
      part(elbow, wrist, 0.038, 0.025, 1, 0.16),
      part(wrist, knuckles, 0.025, 0.028, 1.5),
      part(knuckles, at(knuckles, fore + 1.9, 0.045), 0.02, 0.016, 1.7),
      part(at(wrist, fore, 0.02, wrist[2] - side * 0.025), at(wrist, fore + 0.9, 0.06, wrist[2] - side * 0.03), 0.013, 0.01),
    ];
  };

  return [
    part(pelvis, waist, 0.125, 0.1, 1.45),
    part(waist, chest, 0.1, 0.14, 1.5, 0.05),
    part(chest, neck, 0.14, 0.075, 1.6, 0.08),
    part(neck, chin, 0.056, 0.05),
    part(chin, crown, 0.062, 0.075, 0.86, 0.32),
    ...leg(phase, 1),
    ...leg(phase + Math.PI, -1),
    ...arm(phase, 1),
    ...arm(phase + Math.PI, -1),
  ];
}
