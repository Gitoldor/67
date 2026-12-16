import test from 'node:test';
import assert from 'node:assert/strict';
import { bootGame } from '../main.js';

class Element extends EventTarget {
  constructor(id) {
    super();
    this.id = id;
    this.hidden = false;
    this.textContent = '';
    this.tagName = 'DIV';
    this.style = {};
  }
  setPointerCapture() {}
}
function makeDocument() {
  const ids = ['map', 'loadingState', 'errorState', 'errorMessage', 'retryMap', 'hud', 'speedValue', 'driveControls', 'steerLeft', 'steerRight', 'accelerate', 'brake', 'resetView'];
  const elements = Object.fromEntries(ids.map(id => [id, new Element(id)]));
  const win = new Element('window');
  win.innerHeight = 800;
  win.rafCount = 0;
  win.requestAnimationFrame = callback => { win.nextFrame = callback; win.rafCount += 1; return win.rafCount; };
  win.cancelCount = 0;
  win.cancelAnimationFrame = () => { win.cancelCount += 1; };
  const doc = new Element('document');
  doc.hidden = false;
  doc.defaultView = win;
  doc.getElementById = id => elements[id] || null;
  elements.driveControls.ownerDocument = doc;
  elements.driveControls.querySelector = selector => elements[selector.slice(1)] || null;
  return { doc, win, elements };
}
function dependencies(onCreateMap) {
  const calls = { layers: [], follows: [], offsets: 0, removed: 0 };
  const map = {
    addLayer: layer => calls.layers.push(layer),
    getContainer: () => ({ clientHeight: 800 }),
    jumpTo: options => calls.follows.push(options),
    triggerRepaint() {},
    resize() {},
    remove() { calls.removed += 1; }
  };
  const mapModule = {
    createGameMap: (container, config, callbacks) => onCreateMap(map, callbacks),
    setChaseCameraOffset: () => { calls.offsets += 1; },
    followVehicleCamera: (instance, state) => calls.follows.push(state)
  };
  const carModule = { createCarLayer: getState => ({ id: 'player-car', getState }) };
  return { calls, map, mapModule, carModule, config: { center: [73.82, 15.9], bounds: [73.8, 15.88, 73.84, 15.92], maxFrameDeltaSeconds: 0.05 } };
}

test('boots the map, adds the car layer and reveals driving UI after load', async () => {
  const h = makeDocument();
  const deps = dependencies((map, callbacks) => { callbacks.onReady(map); return map; });
  const game = await bootGame(h.doc, deps);
  assert.equal(h.elements.loadingState.hidden, true);
  assert.equal(h.elements.hud.hidden, false);
  assert.equal(h.elements.driveControls.hidden, false);
  assert.equal(deps.calls.layers.length, 1);
  assert.equal(deps.calls.layers[0].id, 'player-car');
  game.destroy();
  assert.equal(deps.calls.removed, 1);
});

test('shows a retry state after map failure and recovers when retried', async () => {
  const h = makeDocument();
  let attempts = 0;
  const deps = dependencies((map, callbacks) => {
    attempts += 1;
    if (attempts === 1) callbacks.onError(new Error('offline'));
    else callbacks.onReady(map);
    return map;
  });
  const game = await bootGame(h.doc, deps);
  assert.equal(h.elements.errorState.hidden, false);
  assert.match(h.elements.errorMessage.textContent, /offline/i);
  h.elements.retryMap.dispatchEvent(new Event('click'));
  assert.equal(attempts, 2);
  assert.equal(h.elements.errorState.hidden, true);
  assert.equal(h.elements.driveControls.hidden, false);
  game.destroy();
});

test('driving input advances the car and updates the speed display', async () => {
  const h = makeDocument();
  const deps = dependencies((map, callbacks) => { callbacks.onReady(map); return map; });
  const game = await bootGame(h.doc, deps);
  const down = new Event('pointerdown');
  Object.defineProperty(down, 'pointerId', { value: 21 });
  h.elements.accelerate.dispatchEvent(down);
  h.win.nextFrame(100);
  h.win.nextFrame(200);
  assert.ok(game.getVehicleState().speedMps > 0);
  assert.notEqual(h.elements.speedValue.textContent, '000');
  game.destroy();
});


test('pauses the animation loop while hidden and resumes when visible', async () => {
  const h = makeDocument();
  const deps = dependencies((map, callbacks) => { callbacks.onReady(map); return map; });
  const game = await bootGame(h.doc, deps);
  const firstCount = h.win.rafCount;
  h.doc.hidden = true;
  h.doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(h.win.cancelCount > 0);
  h.doc.hidden = false;
  h.doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(h.win.rafCount > firstCount);
  game.destroy();
});


test('shows a readable error if the 3D car layer cannot be added', async () => {
  const h = makeDocument();
  let callbacks;
  const deps = dependencies((map, nextCallbacks) => { callbacks = nextCallbacks; return map; });
  deps.map.addLayer = () => { throw new Error('WebGL layer unavailable'); };
  const game = await bootGame(h.doc, deps);
  assert.doesNotThrow(() => callbacks.onReady(deps.map));
  assert.equal(h.elements.errorState.hidden, false);
  assert.match(h.elements.errorMessage.textContent, /WebGL layer unavailable/);
  game.destroy();
});


test('shows a startup error instead of leaving an infinite loader on unsupported browsers', async () => {
  const h = makeDocument();
  delete h.win.requestAnimationFrame;
  const game = await bootGame(h.doc, {});
  assert.equal(h.elements.loadingState.hidden, true);
  assert.equal(h.elements.errorState.hidden, false);
  assert.match(h.elements.errorMessage.textContent, /does not support animation frames/i);
  assert.equal(h.elements.retryMap.hidden, true);
  game.destroy();
});
