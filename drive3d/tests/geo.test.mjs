import test from 'node:test';
import assert from 'node:assert/strict';
import { isWithinBounds, clampToBounds, metresPerSecondToKmh, capPixelRatio } from '../geo.js';

test('accepts points on the inclusive play-area boundary', () => {
  assert.equal(isWithinBounds([73.82, 15.90], [73.80, 15.88, 73.84, 15.92]), true);
  assert.equal(isWithinBounds([73.85, 15.90], [73.80, 15.88, 73.84, 15.92]), false);
});

test('clamps longitude and latitude independently to the play area', () => {
  assert.deepEqual(clampToBounds([73.90, 15.80], [73.80, 15.88, 73.84, 15.92]), [73.84, 15.88]);
});

test('converts metres per second to kilometres per hour', () => {
  assert.equal(metresPerSecondToKmh(10), 36);
});

test('caps map pixel ratio without lowering normal-density screens', () => {
  assert.equal(capPixelRatio(3, 1.5), 1.5);
  assert.equal(capPixelRatio(1, 1.5), 1);
});
