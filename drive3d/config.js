// Sawantwadi town-centre OSM place node 245633662: 15.90796 N, 73.82053 E.
export const GAME_CONFIG = Object.freeze({
  center: [73.82053, 15.90796],
  // Bounded town-area prototype; prevents the car wandering indefinitely.
  bounds: [73.785, 15.88, 73.855, 15.936],
  tileJsonUrl: 'https://vector.openstreetmap.org/shortbread_v1/tilejson.json',
  cameraPitch: 58,
  cameraZoom: 16.5,
  maxPixelRatio: 1.5,
  maxSpeedKmh: 90,
  maxFrameDeltaSeconds: 0.05,
  roadSnapRadiusPx: 38,
  buildingCollisionRadiusPx: 2,
  carCollisionProbeMeters: 2.3
});
