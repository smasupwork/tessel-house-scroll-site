import test from 'node:test';
import assert from 'node:assert/strict';
import { stagger, seededRandom } from './math.js';

test('stagger: nothing has started at 0, everything is done at 1', () => {
  for (let i = 0; i < 10; i++) {
    assert.equal(stagger(0, i, 10), i === 0 ? 0 : 0);
    assert.equal(stagger(1, i, 10), 1);
  }
});

test('stagger: earlier items are always at least as far along as later ones', () => {
  for (let p = 0; p <= 1; p += 0.05) {
    for (let i = 1; i < 10; i++) assert.ok(stagger(p, i - 1, 10) >= stagger(p, i, 10));
  }
});

test('stagger: a single item just follows the group', () => {
  assert.equal(stagger(0.35, 0, 1, 0.35), 1);
  assert.equal(stagger(0.175, 0, 1, 0.35), 0.5);
});

test('seededRandom repeats for the same seed', () => {
  const a = seededRandom(7), b = seededRandom(7);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});
