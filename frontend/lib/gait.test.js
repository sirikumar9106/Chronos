import assert from 'node:assert/strict';
import { pose } from './gait.js';

let lowest = Infinity;
let highest = -Infinity;
for (let phase = 0; phase < Math.PI * 2; phase += 0.05) {
  const parts = pose(phase);
  assert.equal(parts.length, 23);
  for (const { a, b, r0, r1 } of parts) {
    for (const v of [...a, ...b, r0, r1]) assert.ok(Number.isFinite(v), `bad value at ${phase}`);
    lowest = Math.min(lowest, a[1] - r0, b[1] - r1);
    highest = Math.max(highest, a[1] + r0, b[1] + r1);
    assert.ok(Math.abs(a[0]) < 1 && Math.abs(b[0]) < 1, `limb out of reach at ${phase}`);
  }
}
// Feet meet the floor, and the runner is about 1.8 m tall.
assert.ok(Math.abs(lowest) < 0.08, `feet at ${lowest}`);
assert.ok(highest > 1.7 && highest < 1.9, `head at ${highest}`);
console.log('gait.js ok');
