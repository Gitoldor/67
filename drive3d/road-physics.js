function pointXY(value) {
  if (Array.isArray(value)) return { x: Number(value[0]), y: Number(value[1]) };
  return { x: Number(value?.x), y: Number(value?.y) };
}

function projectGeometryPoint(map, value) {
  const coordinate = pointXY(value);
  const projected = map.project([coordinate.x, coordinate.y]);
  return pointXY(projected);
}

export function closestPointOnSegment(point, start, end) {
  const p = pointXY(point), a = pointXY(start), b = pointXY(end);
  const dx = b.x - a.x, dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared
  ));
  const x = a.x + t * dx, y = a.y + t * dy;
  return { x, y, distance: Math.hypot(p.x - x, p.y - y), t };
}

function lineSets(geometry) {
  if (!geometry?.coordinates) return [];
  if (geometry.type === 'LineString') return [geometry.coordinates];
  if (geometry.type === 'MultiLineString') return geometry.coordinates;
  return [];
}

function angleDistance(a, b) {
  const delta = Math.atan2(Math.sin(a - b), Math.cos(a - b));
  return Math.abs(delta);
}

export function findNearestRoad(map, lngLat, maxDistancePx = 38, preferredHeading = 0) {
  if (!map?.project || !map?.unproject || !map?.queryRenderedFeatures) return null;
  const center = pointXY(map.project(lngLat));
  const radius = Math.max(1, Number(maxDistancePx) || 38);
  let best = null;
  let bestScore = Infinity;
  let features = [];
  try {
    features = map.queryRenderedFeatures(
      [[center.x - radius, center.y - radius], [center.x + radius, center.y + radius]],
      { layers: ['streets'] }
    ) || [];
  } catch {
    return null;
  }

  for (const feature of features) {
    const properties = feature.properties || {};
    for (const line of lineSets(feature.geometry)) {
      for (let index = 1; index < line.length; index += 1) {
        const a = projectGeometryPoint(map, line[index - 1]);
        const b = projectGeometryPoint(map, line[index]);
        if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) continue;
        const nearest = closestPointOnSegment(center, a, b);
        if (nearest.distance > radius) continue;
        let heading = Math.atan2(b.x - a.x, -(b.y - a.y));
        const reverseHeading = (heading + Math.PI) % (Math.PI * 2);
        if (properties.oneway === true) {
          heading = properties.oneway_reverse === true ? reverseHeading : heading;
        } else if (angleDistance(reverseHeading, preferredHeading) < angleDistance(heading, preferredHeading)) {
          heading = reverseHeading;
        }
        const score = nearest.distance + angleDistance(heading, preferredHeading) * 2.5;
        if (score < bestScore) {
          bestScore = score;
          best = { ...nearest, headingRadians: heading, properties };
        }
      }
    }
  }
  if (!best) return null;
  const snapped = map.unproject([best.x, best.y]);
  return {
    lngLat: [Number(snapped.lng ?? snapped[0]), Number(snapped.lat ?? snapped[1])],
    headingRadians: best.headingRadians,
    distancePx: best.distance,
    roadName: best.properties.name || null,
    roadKind: best.properties.kind || null
  };
}

export function pointInRing(point, ring) {
  const p = pointXY(point);
  if (!Array.isArray(ring) || ring.length < 3) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = pointXY(ring[i]), b = pointXY(ring[j]);
    const crosses = ((a.y > p.y) !== (b.y > p.y)) &&
      (p.x < ((b.x - a.x) * (p.y - a.y)) / ((b.y - a.y) || 1e-12) + a.x);
    if (crosses) inside = !inside;
  }
  return inside;
}

function geometryContainsPoint(geometry, point, map) {
  if (!geometry?.coordinates) return false;
  const polygons = geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  return polygons.some(polygon => {
    if (!polygon.length) return false;
    const outer = polygon[0].map(coordinate => projectGeometryPoint(map, coordinate));
    if (!pointInRing(point, outer)) return false;
    return !polygon.slice(1).some(hole =>
      pointInRing(point, hole.map(coordinate => projectGeometryPoint(map, coordinate)))
    );
  });
}

export function isBuildingAt(map, lngLat, radiusPx = 2) {
  if (!map?.project || !map?.queryRenderedFeatures) return false;
  const point = pointXY(map.project(lngLat));
  const radius = Math.max(0, Number(radiusPx) || 0);
  let features = [];
  try {
    features = map.queryRenderedFeatures(
      [[point.x - radius, point.y - radius], [point.x + radius, point.y + radius]],
      { layers: ['buildings-3d'] }
    ) || [];
  } catch {
    return false;
  }
  return features.some(feature => geometryContainsPoint(feature.geometry, point, map));
}

function offsetByMetres(lngLat, heading, distance) {
  const [lng, lat] = lngLat;
  const metresPerDegree = 111320;
  return [
    lng + (Math.sin(heading) * distance) / (metresPerDegree * Math.max(0.01, Math.cos(lat * Math.PI / 180))),
    lat + (Math.cos(heading) * distance) / metresPerDegree
  ];
}

export function constrainVehicleToRoad(map, previous, next, config = {}) {
  const road = findNearestRoad(
    map,
    next.lngLat,
    config.roadSnapRadiusPx ?? 38,
    next.headingRadians
  );
  const front = road && offsetByMetres(road.lngLat, road.headingRadians, config.carCollisionProbeMeters ?? 2.3);
  if (!road ||
      isBuildingAt(map, road.lngLat, config.buildingCollisionRadiusPx ?? 2) ||
      isBuildingAt(map, front, config.buildingCollisionRadiusPx ?? 2)) {
    return {
      ...previous,
      lngLat: [...previous.lngLat],
      speedMps: 0,
      speedKmh: 0,
      blocked: true
    };
  }
  return {
    ...next,
    lngLat: road.lngLat,
    headingRadians: road.headingRadians,
    roadName: road.roadName,
    roadKind: road.roadKind,
    blocked: false
  };
}
