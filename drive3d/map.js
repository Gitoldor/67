import { capPixelRatio } from './geo.js';
import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';

function createStyle(tileJsonUrl) {
  return {
    version: 8,
    sources: {
      osm: {
        type: 'vector',
        url: tileJsonUrl,
        attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Fix the map</a>'
      }
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#b9c9bd' } },
      {
        id: 'water', type: 'fill', source: 'osm', 'source-layer': 'water_polygons',
        paint: { 'fill-color': '#79b7d4', 'fill-opacity': 1 }
      },
      {
        id: 'land', type: 'fill', source: 'osm', 'source-layer': 'land',
        paint: { 'fill-color': '#c9d3bd', 'fill-opacity': 0.75 }
      },
      {
        id: 'streets-casing', type: 'line', source: 'osm', 'source-layer': 'streets',
        paint: {
          'line-color': '#f6f4e9',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.2, 16, 4.5, 18, 8]
        }
      },
      {
        id: 'streets', type: 'line', source: 'osm', 'source-layer': 'streets',
        paint: {
          'line-color': ['match', ['get', 'kind'], 'motorway', '#f1c46d', 'trunk', '#f1c46d', 'primary', '#f4d79a', 'secondary', '#fff0c9', '#fffdf5'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.55, 16, 2.5, 18, 5]
        }
      },
      {
        id: 'buildings-3d', type: 'fill-extrusion', source: 'osm', 'source-layer': 'buildings', minzoom: 14,
        paint: {
          'fill-extrusion-color': '#b5a997',
          'fill-extrusion-height': 7,
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.92
        }
      }
    ]
  };
}

export function createGameMap(container, config, callbacks = {}) {
  const map = new maplibregl.Map({
    container,
    style: createStyle(config.tileJsonUrl),
    center: config.center,
    zoom: config.cameraZoom,
    pitch: config.cameraPitch,
    bearing: 0,
    maxBounds: [[config.bounds[0], config.bounds[1]], [config.bounds[2], config.bounds[3]]],
    minZoom: 13,
    maxZoom: 18,
    attributionControl: true,
    cooperativeGestures: false,
    dragPan: false,
    dragRotate: false,
    scrollZoom: false,
    doubleClickZoom: false,
    touchZoomRotate: false,
    keyboard: false,
    pixelRatio: capPixelRatio(container.ownerDocument?.defaultView?.devicePixelRatio, config.maxPixelRatio),
    canvasContextAttributes: { antialias: false, powerPreference: 'high-performance' }
  });

  let loaded = false;
  map.on('load', () => {
    loaded = true;
    callbacks.onReady?.(map);
  });
  map.on('error', (event) => {
    if (loaded) return;
    const error = event?.error || new Error('Map tiles could not be loaded.');
    callbacks.onError?.(error);
  });
  return map;
}


export function setChaseCameraOffset(map) {
  const height = map.getContainer().clientHeight || 700;
  map.setPadding({ top: Math.round(height * 0.36), right: 0, bottom: 0, left: 0 });
}

export function followVehicleCamera(map, vehicleState) {
  map.jumpTo({
    center: vehicleState.lngLat,
    bearing: vehicleState.headingRadians * 180 / Math.PI
  });
}
