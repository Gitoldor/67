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
