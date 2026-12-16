# Sawantwadi 3D Open-World Drive — Design

Date: 2026-12-16
Repository: Gitoldor/67
Target page: `drive3d.html` (standalone GitHub Pages game)

## Intent

Turn the current 67 DRIVE endless racer into a GTA-style free-roam driving prototype set in real Sawantwadi, Maharashtra. The game should feel like driving around the real town, not racing on a generated track. It must remain usable on Android phones and should not disturb the repository homepage or other pages.

## Approaches considered

1. **MapLibre-only 3D map:** efficient real roads/buildings, but a convincing controllable vehicle and driving effects are awkward without a separate 3D scene.
2. **All Three.js with downloaded OSM geometry:** maximum freedom, but requires building and maintaining a large custom map mesh and is heavier to load on phones.
3. **Hybrid (chosen):** MapLibre GL JS renders the real OSM-based map, pitched camera and extruded mapped buildings; a Three.js custom layer renders the player car and lightweight driving effects in the same map view. This balances real geography, game control and mobile performance.

## Player experience

- Open the standalone game page and see a brief loading state while the map and game assets load.
- Spawn near the centre of Sawantwadi, using a location resolved from OpenStreetMap data rather than a guessed coordinate.
- See a third-person chase view: the car stays near the lower-middle of the screen while the map camera follows it, with a modest pitch and smooth bearing changes.
- Drive freely along the visible town road network using on-screen steering/throttle/brake controls on touch devices and keyboard controls on desktop.
- Buildings mapped in OSM appear as simple 3D extrusions. Where OSM has no building footprint, the map remains open rather than inventing detailed structures.
- Include a recenter/reset control and a small speed display. Keep the interface minimal and readable.

## Goals

- A playable free-roam driving prototype in a real Sawantwadi map area.
- Real OSM road geometry and mapped building footprints.
- Smooth third-person follow camera and responsive car controls.
- Mobile-first performance: capped render resolution, restrained effects, limited scene objects and no unnecessary polling.
- Clear OpenStreetMap attribution and compliance with the chosen vector-tile provider's usage terms.
- Keep the game isolated to `drive3d.html` and any small, dedicated support files.

## Non-goals for this first version

- Multiplayer, online player sync, missions, economy, vehicle garage, pedestrians, traffic AI, interiors, damage systems, or a full GTA feature set.
- Replacing the 67 homepage or changing other app pages.
- Claiming every real building exists in OSM; coverage varies by street and neighbourhood.
- Offline map downloads or aggressive tile caching.

## Technical direction

- Keep the existing standalone page as the entry point; replace its endless-racer experience only after the new version is tested.
- Use MapLibre GL JS for map rendering and camera control, with a vector style/tile source whose availability and terms are checked before selection. Do not use the public OSM raster tile server as an unrestricted game tile backend.
- Use a MapLibre custom 3D layer backed by Three.js for the vehicle and simple effects, sharing MapLibre's render context and map projection. Avoid running a second full-screen WebGL renderer if the custom-layer approach is viable.
- Use OSM road/building data through the selected map style. Movement should be constrained to a practical local play area and use the road network as the driving surface; the exact road-following/steering implementation is a builder decision after inspecting the available OSM geometry.
- Use low-poly/simple car geometry initially; no external 3D model download is required for the first playable build.
- Load only the area around the player; allow map tiles to load naturally as the player moves. Do not run frequent background API requests.
- Keep attribution visible at all times. Respect provider attribution, rate limits, and caching rules.

## Performance and compatibility

- Prioritize Android/mobile browsers and low-to-mid-range devices.
- Start with antialiasing off or restrained, cap device pixel ratio around 1.25–1.5, keep shadows/effects minimal, and pause animation when the page is hidden.
- Provide touch controls with sufficiently large hit areas; also support WASD/arrow keys.
- Show a clear error/retry state if map style or network loading fails.
- The game requires an internet connection for map tiles in this first version.

## Acceptance checks

- `drive3d.html` loads without JavaScript errors on a current mobile browser and desktop browser.
- The initial camera is centred on Sawantwadi and displays real mapped roads.
- The player car is visible, moves in response to touch and keyboard input, and remains aligned to the map as it moves.
- The camera follows smoothly without visible coordinate drift or car/map separation.
- Mapped buildings render in 3D where available; attribution is visible.
- The game remains within the defined local play area and does not silently teleport the player.
- The homepage and unrelated repository pages remain unchanged.
- Verify the published GitHub Pages URL after deployment; do not claim success until the deployed page is checked.

## Open implementation choices

The implementer may choose the specific compliant vector-tile provider/style after checking current terms, and may tune the initial play radius, camera pitch, movement speed, and low-end-device quality settings. If the OSM road data does not support reliable road-constrained driving, use a clearly bounded free-steering prototype and document the limitation rather than pretending roads are collision-accurate.
