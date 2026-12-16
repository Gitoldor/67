import { clampToBounds, isWithinBounds } from './geo.js';

const MAX_REVERSE_MPS = 6;
const ACCELERATION_MPS2 = 4.5;
const REVERSE_ACCELERATION_MPS2 = 3;
const BRAKING_MPS2 = 9;
const ROLLING_DRAG_MPS2 = 0.35;
const MAX_FRAME_SECONDS = 0.1;
const METRES_PER_DEGREE = 111320;

export function createVehicleState(startLngLat) {
  return {
    lngLat: [...startLngLat],
    headingRadians: 0,
    speedMps: 0,
    speedKmh: 0
  };
}

export function updateVehicle(state, input, deltaSeconds, bounds, maxSpeedKmh = 90) {
  const dt = Math.min(MAX_FRAME_SECONDS, Math.max(0, Number(deltaSeconds) || 0));
  let speed = Number(state.speedMps) || 0;
  const throttle = Math.max(-1, Math.min(1, Number(input.throttle) || 0));
  const steering = Math.max(-1, Math.min(1, Number(input.steering) || 0));

  if (input.brake) {
    speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - BRAKING_MPS2 * dt);
  } else if (throttle > 0) {
    speed += ACCELERATION_MPS2 * throttle * dt;
  } else if (throttle < 0) {
    speed += REVERSE_ACCELERATION_MPS2 * throttle * dt;
  } else {
    speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - ROLLING_DRAG_MPS2 * dt);
  }
  const maxForwardMps = Math.max(1, Number(maxSpeedKmh) || 90) / 3.6;
  speed = Math.max(-MAX_REVERSE_MPS, Math.min(maxForwardMps, speed));

  let heading = Number(state.headingRadians) || 0;
  if (Math.abs(speed) > 0.05) {
    const steeringGrip = 0.35 + Math.min(Math.abs(speed) / 8, 1.4);
    heading += steering * steeringGrip * dt * Math.sign(speed);
  }
  heading = ((heading % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  const [lng, lat] = state.lngLat;
  const distance = speed * dt;
  const nextLat = lat + (Math.cos(heading) * distance) / METRES_PER_DEGREE;
  const longitudeScale = METRES_PER_DEGREE * Math.max(0.01, Math.cos(lat * Math.PI / 180));
  const nextLng = lng + (Math.sin(heading) * distance) / longitudeScale;
  const candidate = [nextLng, nextLat];
  let nextSpeed = speed;
  let nextPosition = candidate;
  if (!isWithinBounds(candidate, bounds)) {
    nextPosition = clampToBounds(candidate, bounds);
    nextSpeed = 0;
  }

  return {
    lngLat: nextPosition,
    headingRadians: heading,
    speedMps: nextSpeed,
    speedKmh: Math.round(Math.abs(nextSpeed) * 3.6)
  };
}
