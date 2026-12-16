import test from 'node:test';
import assert from 'node:assert/strict';
import { closestPointOnSegment, findNearestRoad, pointInRing, isBuildingAt, constrainVehicleToRoad } from '../road-physics.js';

test('projects a point onto a road segment and clamps to its ends', () => {
  assert.deepEqual(closestPointOnSegment([5, 4], [0, 0], [10, 0]), { x: 5, y: 0, distance: 4, t: 0.5 });
  assert.deepEqual(closestPointOnSegment([-4, 0], [0, 0], [10, 0]), { x: 0, y: 0, distance: 4, t: 0 });
});

test('finds the closest rendered road and keeps the current travel direction', () => {
  const map = {
    project: ([lng, lat]) => ({ x: lng * 10, y: lat * 10 }),
    unproject: ([x, y]) => ({ lng: x / 10, lat: y / 10 }),
    queryRenderedFeatures: () => [{
      properties: { name: 'Main Road', kind: 'primary' },
      geometry: { type: 'LineString', coordinates: [[0, 1], [1, 1]] }
    }]
  };
  const result = findNearestRoad(map, [0.5, 0.8], 20, Math.PI / 2);
  assert.deepEqual(result.lngLat, [0.5, 1]);
  assert.equal(result.roadName, 'Main Road');
  assert.ok(Math.abs(result.headingRadians - Math.PI / 2) < 0.001);
});

test('finds a nearest point on multi-line road geometry', () => {
  const map = {
    project: ([lng, lat]) => ({ x: lng, y: lat }),
    unproject: ([x, y]) => ({ lng: x, lat: y }),
    queryRenderedFeatures: () => [{
      geometry: { type: 'MultiLineString', coordinates: [[[0, 0], [0, 10]], [[10, 0], [10, 10]]] }
    }]
  };
  assert.deepEqual(findNearestRoad(map, [10, 5], 4, 0).lngLat, [10, 5]);
});

test('point-in-ring detects building interiors but not outside points', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  assert.equal(pointInRing([5, 5], ring), true);
  assert.equal(pointInRing([12, 5], ring), false);
});

test('building collision checks actual geographic footprint geometry', () => {
  const map = {
    project: ([lng, lat]) => ({ x: lng * 10, y: lat * 10 }),
    queryRenderedFeatures: () => [{
      geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] }
    }]
  };
  assert.equal(isBuildingAt(map, [0.5, 0.5]), true);
});

test('stops the car if there is no nearby road', () => {
  const map = { project: () => ({ x: 0, y: 0 }), unproject: () => ({ lng: 0, lat: 0 }), queryRenderedFeatures: () => [] };
  const previous = { lngLat: [73.82, 15.9], speedMps: 4, speedKmh: 14, headingRadians: 0 };
  const next = { lngLat: [73.8201, 15.9], speedMps: 4.2, speedKmh: 15, headingRadians: 0.1 };
  const result = constrainVehicleToRoad(map, previous, next);
  assert.deepEqual(result.lngLat, previous.lngLat);
  assert.equal(result.speedMps, 0);
  assert.equal(result.blocked, true);
});

test('honours the mapped direction of a one-way road', () => {
  const map = {
    project: ([lng, lat]) => ({ x: lng * 10, y: lat * 10 }),
    unproject: ([x, y]) => ({ lng: x / 10, lat: y / 10 }),
    queryRenderedFeatures: () => [{
      properties: { oneway: true, oneway_reverse: true },
      geometry: { type: 'LineString', coordinates: [[0, 1], [1, 1]] }
    }]
  };
  const result = findNearestRoad(map, [0.5, 0.8], 20, Math.PI / 2);
  assert.ok(Math.abs(result.headingRadians - (Math.PI * 1.5)) < 0.001);
});
