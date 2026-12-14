import assert from 'node:assert/strict';
import { pose } from './runner.js';

for (let phase = 0; phase < Math.PI * 2; phase += 0.1) {
  const { far, near } = pose(phase);
  assert.equal(far.length, 5);
  assert.equal(near.length, 7);
  for (const [a, b] of [...far, ...near]) {
    // every limb stays inside the drawing
    for (const [x, y] of [a, b]) assert.ok(Math.abs(x) < 1.2 && y > -0.9 && y < 0.95, `out of frame at ${phase}`);
  }
}
console.log('runner.js ok');
