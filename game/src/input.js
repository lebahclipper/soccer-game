// Striker Valley — input: keyboard movement and shooting, plus mouse clicks
// for shooting toward the cursor and for the on-screen buttons.

export function makeInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 },
  };
}

export const MOVE_KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clickedX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.clickedY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouse.clicked = true;
  });
}

export function readMove(input) {
  let dx = 0;
  let dy = 0;
  if (MOVE_KEYS.left.some((code) => input.keys.has(code))) dx -= 1;
  if (MOVE_KEYS.right.some((code) => input.keys.has(code))) dx += 1;
  if (MOVE_KEYS.up.some((code) => input.keys.has(code))) dy -= 1;
  if (MOVE_KEYS.down.some((code) => input.keys.has(code))) dy += 1;
  return { dx, dy, sprint: input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') };
}

export function pressed(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

export function consumeClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickedX, y: input.mouse.clickedY };
}

/** Which on-screen button (if any) sits under a click point. */
export function buttonAt(state, x, y) {
  return state.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}
