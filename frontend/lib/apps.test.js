import assert from 'node:assert/strict';
import { APPS, nextApp } from './apps.js';

const shown = [];
for (let i = 0; i < 3000; i++) shown.push(nextApp(shown));
for (let i = 2; i < shown.length; i++) {
  assert.notEqual(shown[i], shown[i - 1], `repeat at ${i}`);
  assert.notEqual(shown[i], shown[i - 2], `repeat within three at ${i}`);
}
for (const app of APPS) assert.ok(shown.includes(app), `${app} never shown`);
console.log('apps.js ok');
