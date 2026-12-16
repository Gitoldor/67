# Sawantwadi 3D Open-World Drive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the standalone 67 DRIVE endless racer with a mobile-friendly free-roam driving prototype over real Sawantwadi OSM roads and mapped buildings.

**Architecture:** MapLibre GL JS owns the map, camera, style and OSM vector tiles. A Three.js MapLibre custom layer draws the player car in the same WebGL context, while small pure JavaScript modules handle vehicle motion, input and camera-follow calculations. Keep all game code under `drive3d/` and the entry point at `drive3d.html`; do not modify the homepage or unrelated app pages.

**Tech Stack:** Browser ES modules, MapLibre GL JS, Three.js custom layer, OpenStreetMap-derived vector tiles, Node built-in test runner for pure logic tests.

**Spec:** `docs/superpowers/specs/2026-12-16-sawantwadi-open-world-design.md`

## Global Constraints

- Target page remains `drive3d.html`; unrelated repository pages and homepage remain unchanged.
- Use a compliant vector style/tile provider; do not use the public OSM raster tile server as an unrestricted game tile backend.
- Keep visible OSM and provider attribution; obey provider rate limits, attribution and caching rules.
- Use a single MapLibre WebGL context for the Three.js custom layer; do not create a second full-screen WebGL renderer.
- Spawn near Sawantwadi using a location resolved from OpenStreetMap data, not an invented coordinate.
- Prioritize Android/mobile browsers; cap device pixel ratio around 1.25–1.5, keep effects restrained, and pause animation when the page is hidden.
- Touch controls must have large hit areas; desktop supports WASD and arrow keys.
- Map tiles require internet in v1; no offline downloads, aggressive caching, multiplayer, traffic AI, missions, garage or pedestrians.
- If road data cannot support reliable road-constrained movement, ship a clearly bounded free-steering prototype and label that limitation honestly.

## Review Focus

- **Map style or tile request fails / provider throttles:** show a readable error and retry action; test map error handling and retry wiring in Task 1/4.
- **Small or slow Android device:** keep pixel ratio capped and pause hidden-page rendering; test quality settings and visibility pause in Task 4.
- **Touch pointer is cancelled or leaves a control:** release steering/throttle/brake state; test pointer cancellation and blur cleanup in Task 3.
- **Keyboard focus is inside a button or input:** do not trap arrow/WASD typing; test focus guard in Task 3.
- **Player reaches the edge of the playable area:** clamp or stop movement without teleporting; test bounds in Task 2.

---

## File Structure

- Modify `drive3d.html`: standalone game shell, module entry, loading/error states, HUD and touch controls. Replace the racer only after the new game passes local checks.
- Create `drive3d/config.js`: resolved Sawantwadi start coordinate, play-area bounds, camera values, provider style URL and mobile quality defaults.
- Create `drive3d/geo.js`: pure geographic helpers for bounds checks, metres-per-second conversion and map/vehicle coordinate transforms.
- Create `drive3d/vehicle.js`: pure vehicle state/update functions and speed/steering limits.
- Create `drive3d/controls.js`: pointer and keyboard input state with reliable release/cleanup.
- Create `drive3d/map.js`: MapLibre creation, style readiness, 3D building layer, attribution, camera-follow and retry/error handling.
- Create `drive3d/car-layer.js`: Three.js custom layer, low-poly car, shared-context lifecycle and render updates.
- Create `drive3d/main.js`: boot sequence and module integration; no unrelated app imports.
- Create `drive3d/tests/geo.test.mjs`, `drive3d/tests/vehicle.test.mjs`, and `drive3d/tests/controls.test.mjs`: Node built-in tests for deterministic logic. No package manager or framework is added.

## Tasks

### Task 1: Map provider, configuration and real Sawantwadi map

**Files:**
- Create: `drive3d/config.js`
- Create: `drive3d/geo.js`
- Create: `drive3d/map.js`
- Create: `drive3d/tests/geo.test.mjs`
- Modify: `drive3d.html` (replace page shell only after map module is ready)

**Interfaces:**
- `config.js` exports `GAME_CONFIG` with `center: [longitude, latitude]`, `bounds: [west, south, east, north]`, `tileJsonUrl`, `cameraPitch`, `maxPixelRatio`, and `maxSpeedKmh`.
- `geo.js` exports `isWithinBounds(lngLat, bounds)`, `clampToBounds(lngLat, bounds)`, and `metresPerSecondToKmh(value)`, and `capPixelRatio(devicePixelRatio, maximum)`.
- `map.js` exports `createGameMap(container, config, callbacks)`, `setChaseCameraOffset(map)`, and `followVehicleCamera(map, vehicleState)`.
- Resolve the initial Sawantwadi coordinate from OSM data during implementation and record its source in a code comment. Choose the vector-tile provider only after checking its current terms and free-tier limits; do not hardcode a key or expose a private token.

- [x] **Step 1: Write failing geo tests** in `drive3d/tests/geo.test.mjs`: test inclusive in-bounds coordinates, clamping each edge, and 10 m/s converting to 36 km/h.
- [x] **Step 2: Run the tests** with `node --test drive3d/tests/geo.test.mjs`; expected initial failure because exports do not exist.
- [x] **Step 3: Implement the three geo helpers** in `drive3d/geo.js`; use longitude/latitude order consistently.
- [x] **Step 4: Run geo tests**; expected all assertions pass.
- [x] **Step 5: Verify the chosen vector style provider** against its current published usage, attribution, rate-limit and caching terms; record provider name, style URL and required attribution in `drive3d/config.js`.
- [x] **Step 6: Implement `createGameMap(container, config, callbacks)`** in `drive3d/map.js`: create a pitched MapLibre map, enable navigation only where useful, add a 3D building extrusion layer when the source exposes building height/levels, keep attribution visible, and surface style/network errors through callbacks.
- [x] **Step 7: Wire the map into the temporary page shell** and verify real Sawantwadi roads, attribution and mapped building extrusions appear in a current browser; verify retry after a deliberately invalid style URL.
- [x] **Step 8: Commit** the map foundation.

### Task 2: Three.js player car and bounded movement

**Files:**
- Create: `drive3d/vehicle.js`
- Create: `drive3d/car-layer.js`
- Create: `drive3d/tests/vehicle.test.mjs`
- Modify: `drive3d/map.js`

**Interfaces:**
- `vehicle.js` exports `createVehicleState(startLngLat)` and `updateVehicle(state, input, deltaSeconds, bounds, maxSpeedKmh = 90)`; update returns the new state with `lngLat`, `headingRadians`, `speedMps` and `speedKmh`.
- `car-layer.js` exports `createCarLayer(getVehicleState)`, a MapLibre custom layer with `id: "player-car"`, `type: "custom"`, and `render(gl, args)`.
- Vehicle coordinates remain longitude/latitude at the module boundary; convert to MapLibre Mercator coordinates only for rendering. Movement is clamped to configured local bounds; do not claim road-collision accuracy unless implemented and verified.

- [x] **Step 1: Write failing vehicle tests** in `drive3d/tests/vehicle.test.mjs`: test stationary state, forward acceleration, reverse/brake behavior, steering changing heading while moving, speed cap, and bounds preventing escape.
- [x] **Step 2: Run** `node --test drive3d/tests/vehicle.test.mjs`; expected failure until vehicle exports exist.
- [x] **Step 3: Implement `createVehicleState` and `updateVehicle`** with delta-time-based acceleration, braking, steering, reverse and the configured maximum speed.
- [x] **Step 4: Run vehicle tests**; expected all assertions pass, including long-frame delta clamping to avoid a jump after tab suspension.
- [x] **Step 5: Implement the Three.js custom layer** in `drive3d/car-layer.js`: reuse MapLibre's GL context, disable Three.js auto-clear, build one simple low-poly car, apply MapLibre's projection matrix and render without a separate canvas/context.
- [ ] **Step 6: Add the layer to the map** and verify the car stays geographically aligned while map bearing/zoom changes; check for WebGL errors and resource cleanup.
- [x] **Step 7: Commit** the vehicle and rendering layer.

### Task 3: Touch/keyboard driving and chase camera

**Files:**
- Create: `drive3d/controls.js`
- Create: `drive3d/tests/controls.test.mjs`
- Modify: `drive3d.html`
- Modify: `drive3d/main.js` (created in Task 4 if integration is staged there; otherwise create the input bootstrap here)

**Interfaces:**
- `controls.js` exports `createInputController(root)`, returning `getInput()` and `destroy()`.
- `getInput()` returns `{ throttle: -1 | 0 | 1, steering: -1 | 0 | 1, brake: boolean }`.
- UI elements use stable IDs: `#steerLeft`, `#steerRight`, `#accelerate`, `#brake`, `#speedValue`, and `#resetView`.

- [x] **Step 1: Write failing control tests** in `drive3d/tests/controls.test.mjs`: test pointer down sets the correct input, pointer up/cancel/window blur clears it, simultaneous steering and throttle work, and focused text-entry elements do not receive game keyboard shortcuts.
- [ ] **Step 2: Run** `node --test drive3d/tests/controls.test.mjs`; expected failure until the controller exists.
- [x] **Step 3: Implement `createInputController(root)`** with Pointer Events, keyboard mapping (WASD/arrows, Space for brake), focus guards, pointer-cancel handling and full listener cleanup in `destroy()`.
- [x] **Step 4: Run control tests**; expected all assertions pass.
- [x] **Step 5: Add large mobile controls and minimal HUD** to `drive3d.html`; include speed in km/h, reset/recenter and a short control hint. Ensure touch-action prevents page scrolling only on the controls.
- [x] **Step 6: Implement chase-camera follow** in `map.js`: keep the car around the lower-middle of the viewport, smoothly follow its centre and bearing, and avoid camera jumps when the map first loads.
- [ ] **Step 7: Verify on a phone-sized viewport and desktop**: hold/release each control, combine steering with throttle, rotate/recenter, and confirm no stuck input after interruption.
- [ ] **Step 8: Commit** the controls and chase camera.

### Task 4: Boot, failure states, performance and deployment verification

**Files:**
- Create: `drive3d/main.js`
- Modify: `drive3d.html`
- Modify: `drive3d/map.js`
- Modify: `drive3d/car-layer.js`

**Interfaces:**
- `main.js` exports `bootGame(document)` for testable boot wiring and invokes it once from the page module entry.
- The page exposes loading, ready and error states; retry rebuilds the map and custom layer cleanly.
- The animation loop updates the vehicle from `getInput()`, updates the car layer and camera, and is suspended while `document.hidden` is true.

- [x] **Step 1: Add boot/integration checks** using Node's built-in test runner for required DOM IDs, script module entry and visible attribution text in `drive3d.html`.
- [ ] **Step 2: Run** `node --test drive3d/tests/*.test.mjs`; expected integration checks fail before final wiring.
- [x] **Step 3: Implement `bootGame(document)`** in `drive3d/main.js`: create map, controls and car layer; manage loading/ready/error states; wire retry and reset; dispose previous map/layer on retry.
- [x] **Step 4: Add page lifecycle handling**: cap renderer pixel ratio at the configured 1.25–1.5 range, pause the animation loop while hidden, clamp unusually large frame deltas, and release all inputs on blur/visibility change.
- [x] **Step 5: Run all tests** with `node --test drive3d/tests/*.test.mjs`; expected all pass.
- [x] **Step 6: Run static checks** with `node --check` on every local `.js` module; expected no syntax errors.
- [ ] **Step 7: Browser acceptance test** on Android-sized mobile and desktop: real Sawantwadi roads, mapped 3D buildings, car alignment, touch and keyboard controls, speed HUD, reset/recenter, error/retry, hidden-tab pause, visible attribution, and bounded play area.
- [ ] **Step 8: Confirm the diff changes only `drive3d.html`, `drive3d/` and this plan/spec documentation**; confirm homepage and other app pages are unchanged.
- [ ] **Step 9: Commit and verify the published GitHub Pages URL**. Do not announce the game as live until the deployed page has been opened and checked.

---

## Self-Review

- **Spec coverage:** Real OSM map and Sawantwadi spawn are Task 1; mapped 3D buildings and attribution are Task 1; Three.js shared-context car and aligned movement are Task 2; chase camera, touch/keyboard, speed and reset are Task 3; mobile performance, loading/error/retry, bounded area, deployment and isolation are Task 4. Non-goals remain excluded.
- **Step scan:** Each task has a failing test before implementation, a focused implementation step, a passing test, and a commit or browser verification. No function is left with an undefined signature.
- **Type consistency:** Vehicle state and input types are fixed at the module boundaries; map camera and car layer consume the same `lngLat` vehicle state; UI IDs match the page shell.
- **Review focus:** All five failure classes have a named test or browser acceptance check in the owning task.
- **Proportion:** Four tasks cover one standalone page and three pure-logic modules plus map/render integration; no unrelated architecture or app rewrite is introduced.
