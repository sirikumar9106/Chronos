import assert from 'node:assert/strict';
import { dayLeft } from './day.js';

assert.deepEqual(dayLeft(new Date(2026, 0, 1, 0, 0)), { hours: 24, minutes: 0, fraction: 0 });
assert.deepEqual(dayLeft(new Date(2026, 0, 1, 18, 30)), { hours: 5, minutes: 30, fraction: 1110 / 1440 });
assert.deepEqual(dayLeft(new Date(2026, 0, 1, 23, 59)), { hours: 0, minutes: 1, fraction: 1439 / 1440 });
console.log('day.js ok');
