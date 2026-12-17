import assert from 'node:assert';
import { CONSTELLATIONS } from './stars.js';

const find = (name) => CONSTELLATIONS.find((c) => c.name === name).stars;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Orion's belt is nearly straight, with Betelgeuse at the upper left and Rigel at the lower right, as seen from the north.
const [betelgeuse, , alnitak, alnilam, mintaka, , rigel] = find('orion');
assert((gap(alnitak, alnilam) + gap(alnilam, mintaka)) / gap(alnitak, mintaka) < 1.02);
assert(betelgeuse.x < rigel.x && betelgeuse.y < rigel.y);
// The Dipper's handle points left of its bowl, and the two pointer stars are 5.4 degrees apart on a 25.7 degree figure.
const [dubhe, merak, , , , , alkaid] = find('dipper');
assert(alkaid.x < dubhe.x);
assert(Math.abs(gap(dubhe, merak) / gap(dubhe, alkaid) - 5.37 / 25.7) < 0.015);
console.log('stars: ok');
