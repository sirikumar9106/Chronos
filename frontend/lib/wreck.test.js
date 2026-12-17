import assert from 'node:assert';
import { NEEDLES, PIECES, SHARDS, place, vines } from './wreck.js';

for (const p of [...PIECES, ...SHARDS]) {
  for (let i = 0; i <= 200; i++) {
    const [degrees, inner] = place(p, i / 200, 0);
    const [, outer] = place(p, i / 200, 1);
    assert(outer - inner > 0.04, `the metal has worn through at ${degrees}`);
    assert(inner > 1.12 && outer < 1.7, `out of bounds at ${degrees}`);
  }
}
// Every break stays open, at every depth across the metal.
for (const [a, b] of [[0, 1], [1, 2]]) {
  for (let u = 0; u <= 1; u += 0.1) assert(place(PIECES[b], 0, u)[0] - place(PIECES[a], 1, u)[0] > 3, 'two pieces touch');
}
// Vines stay wrapped close around their needle, with thorns on both sides.
for (const hand of Object.values(NEEDLES)) {
  for (const { at, thick, thorns } of vines(hand)) {
    for (let t = 0; t <= 1; t += 0.01) {
      const [x, y, z] = at(t);
      assert(Math.hypot(x, z) < hand.width * 3 && y < hand.length, 'a vine has come loose');
      assert(thick(t) > 0);
    }
    assert(thorns.some((b) => at(b.t)[0] > 0) && thorns.some((b) => at(b.t)[0] < 0), 'thorns on one side only');
  }
}
console.log('wreck: ok');
