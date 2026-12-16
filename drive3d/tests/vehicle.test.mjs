import test from 'node:test';
import assert from 'node:assert/strict';
import { createVehicleState, updateVehicle } from '../vehicle.js';

const bounds = [73.80, 15.88, 73.84, 15.92];

test('starts stationary at the requested map position', () => {
  const state = createVehicleState([73.82, 15.90]);
  assert.deepEqual(state.lngLat, [73.82, 15.90]);
  assert.equal(state.speedMps, 0);
});

test('accelerates forward when throttle is held', () => {
  const next = updateVehicle(createVehicleState([73.82, 15.90]), { throttle: 1, steering: 0, brake: false }, 0.5, bounds);
  assert.ok(next.speedMps > 0);
  assert.ok(next.lngLat[1] > 15.90);
});

test('brakes and allows reverse throttle', () => {
  const moving = { ...createVehicleState([73.82, 15.90]), speedMps: 5 };
  const braking = updateVehicle(moving, { throttle: 0, steering: 0, brake: true }, 0.5, bounds);
  assert.ok(braking.speedMps < 5 && braking.speedMps >= 0);
  const reversing = updateVehicle(createVehicleState([73.82, 15.90]), { throttle: -1, steering: 0, brake: false }, 0.5, bounds);
  assert.ok(reversing.speedMps < 0);
});

test('steers while moving and respects the forward speed cap', () => {
  const start = { ...createVehicleState([73.82, 15.90]), speedMps: 24.9 };
  const next = updateVehicle(start, { throttle: 1, steering: 1, brake: false }, 0.5, bounds);
  assert.ok(next.headingRadians > 0);
  assert.ok(next.speedMps <= 25);
});

test('stops at the play-area edge instead of teleporting outside it', () => {
  const start = { ...createVehicleState([73.8399999, 15.90]), headingRadians: Math.PI / 2, speedMps: 10 };
  const next = updateVehicle(start, { throttle: 1, steering: 0, brake: false }, 0.5, bounds);
  assert.ok(next.lngLat[0] <= 73.84);
  assert.equal(next.speedMps, 0);
});

test('caps unusually long frame deltas to prevent a tab-resume jump', () => {
  const start = createVehicleState([73.82, 15.90]);
  const longFrame = updateVehicle(start, { throttle: 1, steering: 0, brake: false }, 8, bounds);
  assert.equal(longFrame.speedMps, 0.45);
});

test('uses the configured maximum speed when one is supplied', () => {
  const start = { ...createVehicleState([73.82, 15.90]), speedMps: 9.9 };
  const next = updateVehicle(start, { throttle: 1, steering: 0, brake: false }, 0.5, bounds, 36);
  assert.ok(next.speedMps <= 10);
});
