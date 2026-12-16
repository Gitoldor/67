import { capPixelRatio } from './geo.js';
import * as maplibregl from 'https://unpkg.com/maplibre-gl@6.22.0/dist/maplibre-gl.mjs';

function createStyle(tileJsonUrl) {
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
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
          'line-color': '#303a36',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1.7, 16, 5.2, 18, 9],
          'line-opacity': 0.96
        }
      },
      {
        id: 'streets', type: 'line', source: 'osm', 'source-layer': 'streets',
        paint: {
          'line-color': ['match', ['get', 'kind'], 'motorway', '#f8f8f1', 'trunk', '#f8f8f1', 'primary', '#f8f8f1', 'secondary', '#f8f8f1', '#e9ece5'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 16, 2.6, 18, 4.6]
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
      },
      {
        id: 'street-names', type: 'symbol', source: 'osm', 'source-layer': 'street_labels', minzoom: 14,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name'], ['get', 'ref']],
          'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 14, 9, 17, 12],
          'text-max-angle': 30,
          'text-padding': 5,
          'text-keep-upright': true
        },
        paint: {
          'text-color': '#35403a',
          'text-halo-color': '#f1f0e8',
          'text-halo-width': 1.5
        }
      },
      {
        id: 'place-names', type: 'symbol', source: 'osm', 'source-layer': 'place_labels',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 15, 15],
          'text-max-width': 10
        },
        paint: {
          'text-color': '#26352f',
          'text-halo-color': '#e9eee5',
          'text-halo-width': 2
        }
      },
      {
        id: 'poi-dots', type: 'circle', source: 'osm', 'source-layer': 'pois', minzoom: 15,
        filter: ['has', 'name'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 15, 2.5, 18, 4],
          'circle-color': ['case', ['has', 'shop'], '#d28a48', ['has', 'amenity'], '#4b8b83', '#647b91'],
          'circle-stroke-color': '#f8f7f0',
          'circle-stroke-width': 1.2
        }
      },
      {
        id: 'poi-names', type: 'symbol', source: 'osm', 'source-layer': 'pois', minzoom: 15,
        filter: ['has', 'name'],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 15, 9, 18, 11],
          'text-offset': [0, 1.1],
          'text-anchor': 'top',
          'text-max-width': 9,
          'text-optional': true
        },
        paint: {
          'text-color': '#283b36',
          'text-halo-color': '#f2f1e9',
          'text-halo-width': 1.5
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
