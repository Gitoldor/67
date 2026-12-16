export function isWithinBounds(lngLat, bounds) {
  const [west, south, east, north] = bounds;
  const [lng, lat] = lngLat;
  return Number.isFinite(lng) && Number.isFinite(lat) &&
    lng >= west && lng <= east && lat >= south && lat <= north;
}

export function clampToBounds(lngLat, bounds) {
  const [west, south, east, north] = bounds;
  const [lng, lat] = lngLat;
  return [
    Math.min(east, Math.max(west, lng)),
    Math.min(north, Math.max(south, lat))
  ];
}

export function metresPerSecondToKmh(value) {
  return value * 3.6;
}

export function capPixelRatio(devicePixelRatio, maximum = 1.5) {
  const max = Math.max(1, Number(maximum) || 1.5);
  const actual = Math.max(1, Number(devicePixelRatio) || 1);
  return Math.min(actual, max);
}
