# Sawantwadi Drive

This folder contains the standalone 3D driving prototype loaded by `../drive3d.html`.

## Controls

- Touch: left/right steering, drive and brake buttons.
- Desktop: WASD or arrow keys; Space brakes. S / Arrow Down reverses.
- Reset button returns the car and camera to the Sawantwadi town-centre start.

## Map source

The map uses MapLibre GL JS and OpenStreetMap Shortbread vector tiles from the official OSM vector tile service. Keep the visible OpenStreetMap attribution and Fix the map link, allow normal browser tile caching, and do not bulk-download tiles. The vector service is best-effort and has no availability guarantee. Its policy warns that access may be withdrawn for commercial services or projects seeking donations; before monetizing or expecting production traffic, switch to a commercial tile provider or host Shortbread tiles yourself. The source URL is isolated in `config.js` for that switch.

The spawn is the Sawantwadi OSM place node 245633662 (15.90796 N, 73.82053 E). The play area is bounded in `config.js`.

## Prototype limitation

Version 1 is a bounded free-steering prototype over real mapped roads and building footprints. The car is not snapped to road centre-lines and does not yet have road-edge or building collision detection. Building footprints are extruded to a generic height because this Shortbread building layer does not expose per-building height fields. Do not describe the prototype as road-collision-accurate or as having exact building heights.

## Performance

The Three.js player car shares MapLibre's WebGL context through a custom 3D layer. The map is not redrawn every animation frame while the car is parked. The animation loop pauses when the page is hidden. Map tiles require an internet connection.
