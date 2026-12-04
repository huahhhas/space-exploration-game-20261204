// Keyboard and mouse, read once per frame. Arrow keys or WASD thrust, E or Space
// scans, H shows the how-to panel, P pauses, Enter confirms. A mouse click on a
// world locks it as the navigation target; a click on the SCAN chip scans.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_HELP = 'help';
export const ACTION_SCAN = 'scan';

const THRUST_KEYS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(codeOf(event));
    held.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => held.delete(codeOf(event)));
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  window.addEventListener('blur', () => held.clear());

  /** Thrust direction this frame, from whatever movement keys are held. */
  function thrustVector() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const dir = THRUST_KEYS[code];
      if (dir) { x += dir.x; y += dir.y; }
    }
    return (x === 0 && y === 0) ? null : { x, y };
  }

  function scanHeld() {
    return held.has('KeyE') || held.has('Space');
  }

  function takeAction(action) {
    const codes = {
      [ACTION_CONFIRM]: ['Enter', 'NumpadEnter'],
      [ACTION_PAUSE]: ['KeyP', 'Escape'],
      [ACTION_HELP]: ['KeyH'],
      [ACTION_SCAN]: ['KeyE'],
    }[action] ?? [];
    for (const code of codes) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
    }
    return false;
  }

  function takeClick() {
    const c = click;
    click = null;
    return c;
  }

  function endFrame() {
    pressed.clear();
  }

  return { thrustVector, scanHeld, takeAction, takeClick, endFrame };
}
