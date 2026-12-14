import assert from 'node:assert/strict';
import { COLS, ROWS, snakeGame } from './snake.js';

let fruit = 0;
for (let game = 0; game < 200; game++) {
  const s = snakeGame();
  let steps = 0;
  while (!s.dead) {
    s.step(steps < 40);
    steps++;
    if (s.dead) break;
    const cells = new Set(s.body.map(([x, y]) => `${x},${y}`));
    assert.equal(cells.size, s.body.length, 'snake overlaps itself while alive');
    for (const [x, y] of s.body) assert.ok(x >= 0 && y >= 0 && x < COLS && y < ROWS, 'snake left the board');
    assert.ok(steps < 40 + COLS + ROWS, 'snake should crash soon after it stops steering');
  }
  fruit += s.score;
}
assert.ok(fruit > 200, 'the bot should eat fruit');
console.log('snake.js ok');
