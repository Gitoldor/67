import { GAME_CONFIG } from './config.js';
import { createInputController } from './controls.js';
import { createVehicleState, updateVehicle } from './vehicle.js';
import { constrainVehicleToRoad } from './road-physics.js';

const REQUIRED_IDS = [
  'map', 'loadingState', 'errorState', 'errorMessage', 'retryMap',
  'hud', 'speedValue', 'driveControls', 'resetView',
  'steerLeft', 'steerRight', 'accelerate', 'brake'
];

export async function bootGame(doc, dependencies = {}) {
  const elements = Object.fromEntries(REQUIRED_IDS.map(id => [id, doc.getElementById(id)]));
  const missing = REQUIRED_IDS.filter(id => !elements[id]);
  if (missing.length) throw new Error(
    `Game page is missing required elements: ${missing.join(', ')}`
  );

  const win = doc.defaultView;
  const showStartupError = error => {
    elements.loadingState.hidden = true;
    elements.errorState.hidden = false;
    elements.errorMessage.textContent = error?.message || 'The game could not start in this browser.';
    elements.hud.hidden = true;
    elements.driveControls.hidden = true;
  };
  if (!win?.requestAnimationFrame) {
    showStartupError(new Error('This browser does not support animation frames.'));
    elements.retryMap.hidden = true;
    return { destroy() {} };
  }
  const config = dependencies.config || GAME_CONFIG;
  let mapModule;
  let carModule;
  try {
    mapModule = dependencies.mapModule || await import('./map.js');
    carModule = dependencies.carModule || await import('./car-layer.js');
  } catch (error) {
    showStartupError(error);
    const reload = () => win.location?.reload?.();
    elements.retryMap.addEventListener('click', reload);
    return { destroy: () => elements.retryMap.removeEventListener('click', reload) };
  }
  const controls = createInputController(elements.driveControls);
  const listeners = [];
  let map = null;
  let vehicleState = createVehicleState(config.center);
  let ready = false;
  let destroyed = false;
  let frameId = null;
  let previousTime = 0;

  const listen = (target, type, handler) => {
    target.addEventListener(type, handler);
    listeners.push(() => target.removeEventListener(type, handler));
  };
  const stopLoop = () => {
    if (frameId !== null) win.cancelAnimationFrame?.(frameId);
    frameId = null;
    previousTime = 0;
  };
  const setLoading = visible => { elements.loadingState.hidden = !visible; };
  const setError = visible => { elements.errorState.hidden = !visible; };
  const showError = error => {
    ready = false;
    stopLoop();
    setLoading(false);
    setError(true);
    elements.errorMessage.textContent = error?.message || 'Map could not be loaded. Check your connection and try again.';
    elements.hud.hidden = true;
    elements.driveControls.hidden = true;
  };

  const frame = time => {
    frameId = null;
    if (destroyed || !ready || doc.hidden) return;
    const delta = previousTime ? Math.min((time - previousTime) / 1000, config.maxFrameDeltaSeconds || 0.05) : 0;
    previousTime = time;
    const unconstrainedState = updateVehicle(vehicleState, controls.getInput(), delta, config.bounds, config.maxSpeedKmh);
    const moved = unconstrainedState.lngLat[0] !== vehicleState.lngLat[0] ||
      unconstrainedState.lngLat[1] !== vehicleState.lngLat[1];
    const nextState = moved && typeof map?.queryRenderedFeatures === 'function'
      ? constrainVehicleToRoad(map, vehicleState, unconstrainedState, config)
      : unconstrainedState;
    const changed = nextState.lngLat[0] !== vehicleState.lngLat[0] ||
      nextState.lngLat[1] !== vehicleState.lngLat[1] ||
      nextState.headingRadians !== vehicleState.headingRadians ||
      nextState.speedMps !== vehicleState.speedMps;
    vehicleState = nextState;
    elements.speedValue.textContent = String(vehicleState.speedKmh).padStart(3, '0');
    if (changed) {
      mapModule.followVehicleCamera(map, vehicleState);
      map.triggerRepaint();
    }
    frameId = win.requestAnimationFrame(frame);
  };
  const startLoop = () => {
    if (!ready || destroyed || doc.hidden || frameId !== null) return;
    frameId = win.requestAnimationFrame(frame);
  };

  const onMapReady = instance => {
    if (destroyed || ready) return;
    try {
      map = instance;
      map.addLayer(carModule.createCarLayer(() => vehicleState));
      mapModule.setChaseCameraOffset(map);
      ready = true;
      setLoading(false);
      setError(false);
      elements.hud.hidden = false;
      elements.driveControls.hidden = false;
      elements.speedValue.textContent = '000';
      startLoop();
    } catch (error) {
      showError(error);
    }
  };

  const startMap = () => {
    ready = false;
    elements.retryMap.hidden = false;
    setLoading(true);
    setError(false);
    elements.hud.hidden = true;
    elements.driveControls.hidden = true;
    try {
      const instance = mapModule.createGameMap(elements.map, config, {
        onReady: onMapReady,
        onError: showError
      });
      map = instance;
    } catch (error) {
      showError(error);
    }
  };

  const retry = () => {
    stopLoop();
    ready = false;
    map?.remove?.();
    map = null;
    vehicleState = createVehicleState(config.center);
    startMap();
  };
  const reset = () => {
    vehicleState = createVehicleState(config.center);
    if (ready && map) mapModule.followVehicleCamera(map, vehicleState);
    elements.speedValue.textContent = '000';
  };
  const resize = () => {
    if (!map) return;
    map.resize();
    mapModule.setChaseCameraOffset(map);
    if (ready) mapModule.followVehicleCamera(map, vehicleState);
  };
  const visibility = () => {
    if (doc.hidden) stopLoop();
    else startLoop();
  };

  listen(elements.retryMap, 'click', retry);
  listen(elements.resetView, 'click', reset);
  listen(win, 'resize', resize);
  listen(doc, 'visibilitychange', visibility);
  startMap();

  return {
    getVehicleState: () => ({ ...vehicleState, lngLat: [...vehicleState.lngLat] }),
    retry,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopLoop();
      controls.destroy();
      for (const remove of listeners.splice(0)) remove();
      map?.remove?.();
      map = null;
    }
  };
}

if (typeof document !== 'undefined' && document.getElementById('map')) {
  bootGame(document).catch(error => console.error('Sawantwadi Drive failed to start:', error));
}
