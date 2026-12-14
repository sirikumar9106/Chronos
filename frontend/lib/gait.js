// A running cycle in metres: x points forward, y up, z to the runner's left.
// Angles are measured from straight down, positive towards the front.
const at = (p, angle, length, z = p[2]) => [p[0] + Math.sin(angle) * length, p[1] - Math.cos(angle) * length, z];

// Each part is a tapered tube from a to b: radius r0 to r1, zs widens it sideways, bulge swells the middle.
const part = (a, b, r0, r1, zs = 1, bulge = 0) => ({ a, b, r0, r1, zs, bulge });

export function pose(phase) {
  const lean = 0.13;
  const pelvis = [0, 0.99 - 0.035 * Math.cos(2 * phase), 0];
  const waist = at(pelvis, Math.PI - lean, 0.17);
  const chest = at(waist, Math.PI - lean, 0.17);
  const neck = at(chest, Math.PI - lean, 0.2);
  const head = at(neck, Math.PI - lean - 0.08, 0.17);

  const leg = (p, side) => {
    const hip = [pelvis[0] - 0.01, pelvis[1] - 0.04, side * 0.095];
    const thigh = 0.22 + 0.62 * Math.sin(p);
    // The knee folds most just after the foot leaves the ground, and stays nearly straight on landing.
    const bend = 0.3 + 1.6 * Math.max(0, Math.cos(p + 0.55)) ** 1.5;
    const knee = at(hip, thigh, 0.45);
    const ankle = at(knee, thigh - bend, 0.44);
    const toe = at(ankle, thigh - bend + 1.62 - 0.45 * Math.max(0, -Math.sin(p)), 0.21);
    return [part(hip, knee, 0.088, 0.058), part(knee, ankle, 0.055, 0.034, 1, 0.22), part(ankle, toe, 0.036, 0.026, 1.35)];
  };

  // Each arm swings against the leg on its own side.
  const arm = (p, side) => {
    const shoulder = [neck[0] - 0.03, neck[1] - 0.05, side * 0.185];
    const upper = -0.7 * Math.sin(p) - 0.1;
    const fore = upper + 1.45 - 0.25 * Math.sin(p);
    const elbow = at(shoulder, upper, 0.29);
    const wrist = at(elbow, fore, 0.26);
    const hand = at(wrist, fore + 0.2, 0.09);
    return [part(shoulder, elbow, 0.05, 0.041, 1, 0.1), part(elbow, wrist, 0.04, 0.029, 1, 0.12), part(wrist, hand, 0.031, 0.025, 1.4)];
  };

  return [
    part(pelvis, waist, 0.118, 0.1, 1.5),
    part(waist, chest, 0.1, 0.125, 1.42),
    part(chest, neck, 0.125, 0.095, 1.62, 0.06),
    part(neck, at(neck, Math.PI - lean, 0.1), 0.05, 0.046),
    part(head, head, 0.1, 0.1, 0.84),
    part([neck[0] - 0.03, neck[1] - 0.06, 0.18], [neck[0] - 0.03, neck[1] - 0.06, 0.18], 0.06, 0.06),
    part([neck[0] - 0.03, neck[1] - 0.06, -0.18], [neck[0] - 0.03, neck[1] - 0.06, -0.18], 0.06, 0.06),
    ...leg(phase, 1),
    ...leg(phase + Math.PI, -1),
    ...arm(phase, 1),
    ...arm(phase + Math.PI, -1),
  ];
}
