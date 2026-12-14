// A side-view runner as thick line segments. Units: 1 is about half the body height, y points down.
const step = ([x, y], angle, length) => [x + Math.sin(angle) * length, y + Math.cos(angle) * length];

export function pose(phase) {
  const bob = -Math.abs(Math.cos(phase)) * 0.05;
  const hip = [0, bob];
  const chest = [0.14, bob - 0.5];
  const head = [0.21, bob - 0.71];

  const leg = (p) => {
    const thigh = Math.sin(p) * 0.8 + 0.1;
    // The knee folds while the leg swings forward and stays nearly straight on the ground.
    const fold = 0.25 + 1.4 * Math.max(0, Math.cos(p));
    const knee = step(hip, thigh, 0.45);
    const ankle = step(knee, thigh - fold, 0.45);
    return [[hip, knee, 0.1], [knee, ankle, 0.065], [ankle, step(ankle, thigh - fold + 1.5, 0.13), 0.04]];
  };
  const arm = (p) => {
    const upper = -Math.sin(p) * 0.9;
    const elbow = step(chest, upper, 0.3);
    return [[chest, elbow, 0.062], [elbow, step(elbow, upper + 1.5, 0.28), 0.045]];
  };

  // Far side first, so the near limbs are drawn over it.
  return {
    far: [...leg(phase + Math.PI), ...arm(phase + Math.PI)],
    near: [[hip, chest, 0.135], [head, head, 0.12], ...leg(phase), ...arm(phase)],
  };
}
