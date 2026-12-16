const CONTROL_ACTIONS = {
  steerLeft: 'left',
  steerRight: 'right',
  accelerate: 'accelerate',
  brake: 'brake'
};

function isEditable(target) {
  if (!target) return false;
  const tag = String(target.tagName || '').toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable === true;
}

export function createInputController(root) {
  const doc = root.ownerDocument;
  const win = doc?.defaultView;
  const pointerActions = new Map();
  const pressedKeys = new Set();
  const listeners = [];
  let destroyed = false;

  const listen = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    listeners.push(() => target.removeEventListener(type, handler, options));
  };

  for (const [id, action] of Object.entries(CONTROL_ACTIONS)) {
    const button = root.querySelector(`#${id}`);
    if (!button) continue;
    listen(button, 'pointerdown', event => {
      if (event.button !== undefined && event.button !== 0) return;
      event.preventDefault?.();
      const pointerId = event.pointerId ?? 1;
      pointerActions.set(pointerId, action);
      button.setPointerCapture?.(pointerId);
    });
    const release = event => pointerActions.delete(event.pointerId ?? 1);
    listen(button, 'pointerup', release);
    listen(button, 'pointercancel', release);
    listen(button, 'lostpointercapture', release);
    listen(button, 'contextmenu', event => event.preventDefault?.());
  }

  const keydown = event => {
    if (isEditable(event.target) || isEditable(doc.activeElement)) return;
    const key = String(event.key || '').toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', ' '].includes(key)) {
      pressedKeys.add(key);
      event.preventDefault?.();
    }
  };
  const keyup = event => pressedKeys.delete(String(event.key || '').toLowerCase());
  const clear = () => {
    pointerActions.clear();
    pressedKeys.clear();
  };

  listen(doc, 'keydown', keydown);
  listen(doc, 'keyup', keyup);
  listen(win, 'blur', clear);
  listen(doc, 'visibilitychange', () => { if (doc.hidden) clear(); });

  return {
    getInput() {
      const actions = new Set(pointerActions.values());
      const left = actions.has('left') || pressedKeys.has('a') || pressedKeys.has('arrowleft');
      const right = actions.has('right') || pressedKeys.has('d') || pressedKeys.has('arrowright');
      const forward = actions.has('accelerate') || pressedKeys.has('w') || pressedKeys.has('arrowup');
      const reverse = pressedKeys.has('s') || pressedKeys.has('arrowdown');
      return {
        throttle: forward ? 1 : reverse ? -1 : 0,
        steering: left === right ? 0 : left ? -1 : 1,
        brake: actions.has('brake') || pressedKeys.has(' ')
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clear();
      for (const remove of listeners.splice(0)) remove();
    }
  };
}
