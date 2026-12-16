import test from 'node:test';
import assert from 'node:assert/strict';
import { createInputController } from '../controls.js';

class Target extends EventTarget {
  constructor(id = '') { super(); this.id = id; this.style = {}; }
  setPointerCapture() {}
}
function makeHarness() {
  const ids = ['steerLeft', 'steerRight', 'accelerate', 'brake'];
  const elements = Object.fromEntries(ids.map(id => [id, new Target(id)]));
  const win = new Target('window');
  const doc = new Target('document');
  doc.activeElement = null;
  doc.defaultView = win;
  const root = new Target('root');
  root.ownerDocument = doc;
  root.querySelector = selector => elements[selector.slice(1)] || null;
  return { root, doc, win, elements };
}
function pointer(target, type, pointerId) {
  const event = new Event(type);
  Object.defineProperty(event, 'pointerId', { value: pointerId });
  target.dispatchEvent(event);
}
function key(target, type, value) {
  const event = new Event(type, { cancelable: true });
  Object.defineProperty(event, 'key', { value });
  target.dispatchEvent(event);
}

test('pointer down and up controls steering and throttle', () => {
  const h = makeHarness();
  const controls = createInputController(h.root);
  pointer(h.elements.steerLeft, 'pointerdown', 1);
  pointer(h.elements.accelerate, 'pointerdown', 2);
  assert.deepEqual(controls.getInput(), { throttle: 1, steering: -1, brake: false });
  pointer(h.elements.steerLeft, 'pointerup', 1);
  pointer(h.elements.accelerate, 'pointerup', 2);
  assert.deepEqual(controls.getInput(), { throttle: 0, steering: 0, brake: false });
  controls.destroy();
});

test('pointer cancellation and window blur release held controls', () => {
  const h = makeHarness();
  const controls = createInputController(h.root);
  pointer(h.elements.brake, 'pointerdown', 7);
  pointer(h.elements.brake, 'pointercancel', 7);
  assert.equal(controls.getInput().brake, false);
  pointer(h.elements.accelerate, 'pointerdown', 8);
  h.win.dispatchEvent(new Event('blur'));
  assert.equal(controls.getInput().throttle, 0);
  controls.destroy();
});

test('keyboard supports steering, throttle and reverse together', () => {
  const h = makeHarness();
  const controls = createInputController(h.root);
  key(h.doc, 'keydown', 'ArrowRight');
  key(h.doc, 'keydown', 'w');
  assert.deepEqual(controls.getInput(), { throttle: 1, steering: 1, brake: false });
  key(h.doc, 'keyup', 'w');
  key(h.doc, 'keydown', 's');
  assert.equal(controls.getInput().throttle, -1);
  key(h.doc, 'keyup', 'ArrowRight');
  key(h.doc, 'keyup', 's');
  assert.deepEqual(controls.getInput(), { throttle: 0, steering: 0, brake: false });
  controls.destroy();
});

test('focused text entry does not trigger game keyboard controls', () => {
  const h = makeHarness();
  h.doc.activeElement = { tagName: 'INPUT', isContentEditable: false };
  const controls = createInputController(h.root);
  key(h.doc, 'keydown', 'w');
  key(h.doc, 'keydown', ' ');
  assert.deepEqual(controls.getInput(), { throttle: 0, steering: 0, brake: false });
  controls.destroy();
});


test('visibility change clears controls that were being held', () => {
  const h = makeHarness();
  const controls = createInputController(h.root);
  pointer(h.elements.accelerate, 'pointerdown', 33);
  h.doc.hidden = true;
  h.doc.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(controls.getInput(), { throttle: 0, steering: 0, brake: false });
  controls.destroy();
});
