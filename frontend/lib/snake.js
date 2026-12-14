export const COLS = 16;
export const ROWS = 22;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Classic snake, played by a simple bot: it chases the fruit while steering,
// and dies on hitting a wall or biting itself.
export function snakeGame(random = Math.random) {
  const s = { body: [[5, 11], [4, 11], [3, 11]], dir: 0, fruit: [11, 11], score: 0, dead: false };
  const free = (x, y, body) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !body.some(([a, b]) => a === x && b === y);
  const gap = ({ x, y }) => Math.abs(x - s.fruit[0]) + Math.abs(y - s.fruit[1]);

  s.step = (steer) => {
    if (s.dead) return;
    const [hx, hy] = s.body[0];
    const tail = s.body.slice(0, -1); // the tail moves away this step
    if (steer) {
      const options = [0, 1, 2, 3]
        .filter((d) => d !== (s.dir + 2) % 4)
        .map((d) => ({ d, x: hx + DIRS[d][0], y: hy + DIRS[d][1] }))
        .filter((o) => free(o.x, o.y, tail))
        .sort((a, b) => gap(a) - gap(b));
      if (options.length) s.dir = options[0].d;
    }
    const x = hx + DIRS[s.dir][0];
    const y = hy + DIRS[s.dir][1];
    const ate = x === s.fruit[0] && y === s.fruit[1];
    if (!free(x, y, ate ? s.body : tail)) {
      s.dead = true;
      return;
    }
    s.body.unshift([x, y]);
    if (!ate) s.body.pop();
    else {
      s.score++;
      do s.fruit = [Math.floor(random() * COLS), Math.floor(random() * ROWS)];
      while (!free(...s.fruit, s.body));
    }
  };
  return s;
}
