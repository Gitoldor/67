# Sawantwadi Drive

This folder contains the standalone 3D driving prototype loaded by `../drive3d.html`.

## Controls

- Touch: left/right steering, drive and brake buttons.
- Desktop: WASD or arrow keys; Space brakes. S / Arrow Down reverses.
- Reset button returns the car and camera to the Sawantwadi town-centre start.

## Map source

The map uses MapLibre GL JS and OpenStreetMap Shortbread vector tiles from the official OSM vector tile service. Keep the visible OpenStreetMap attribution and Fix the map link, allow normal browser tile caching, and do not bulk-download tiles. The vector service is best-effort and has no availability guarantee. Its policy warns that access may be withdrawn for commercial services or projects seeking donations; before monetizing or expecting production traffic, switch to a commercial tile provider or host Shortbread tiles yourself. The source URL is isolated in `config.js` for that switch.

The spawn is the Sawantwadi OSM place node 245633662 (15.90796 N, 73.82053 E). The play area is bounded in `config.js`.

## Driving and map behaviour

The car now follows the nearest visible OSM road centre-line while moving, respects mapped one-way direction, and stops if no road is available within the snap radius. It checks the rendered OSM building footprints at the car and its front and blocks movement into a building. This is a lightweight local driving constraint, not a full lane graph: it does not yet enforce traffic rules or perfect junction routing.

Street names, populated-place labels, and named shops/amenities are shown when those names exist in the OpenStreetMap data. Coverage depends on local mapping completeness; an unnamed or unmapped shop cannot be labelled automatically.

## Known map-data limit

The public OpenStreetMap Shortbread building layer currently exposes footprints with a placeholder `dummy` property, not per-building height or level values. The game therefore uses a consistent 7 m extrusion rather than inventing building heights. Exact heights need a separate OSM data source that includes those tags or a locally prepared tile set.

This remains a free-drive prototype. It does not yet include traffic AI, pedestrians, missions, garages, multiplayer, or building interiors.

## Performance

The Three.js player car shares MapLibre's WebGL context through a custom 3D layer. The map is not redrawn every animation frame while the car is parked. The animation loop pauses when the page is hidden. Map tiles require an internet connection.
