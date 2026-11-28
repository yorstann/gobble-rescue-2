// Keyboard, mouse and touch input for Gobble Rescue 2. The game reads only
// these edge-triggered flags, so the same code drives a human, a touch
// screen and the scripted test bot.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const state = {
    held, pressed,
    anyKey: false,
    press(code) { if (!held.has(code)) pressed.add(code); held.add(code); this.anyKey = true; },
    release(code) { held.delete(code); },
    endFrame() { pressed.clear(); },
    jumpPressed() { return pressed.has('Space') || pressed.has('ArrowUp') || pressed.has('KeyW') || pressed.has('PointerJump'); },
    jumpHeld() { return held.has('Space') || held.has('ArrowUp') || held.has('KeyW') || held.has('PointerJump'); },
    downPressed() { return pressed.has('ArrowDown') || pressed.has('KeyS') || pressed.has('PointerDown'); },
    downHeld() { return held.has('ArrowDown') || held.has('KeyS') || held.has('PointerDown'); },
    dashPressed() { return pressed.has('ShiftLeft') || pressed.has('ShiftRight') || pressed.has('KeyX') || pressed.has('PointerDash'); },
    decoyPressed() { return pressed.has('KeyC') || pressed.has('PointerDecoy'); },
    pausePressed() { return pressed.has('KeyP') || pressed.has('Escape'); },
    mutePressed() { return pressed.has('KeyM'); },
  };

  const keyHandler = (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    state.press(e.code);
  };
  const keyUp = (e) => state.release(e.code);
  window.addEventListener('keydown', keyHandler);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', () => held.clear());

  // Mouse / touch: tap left half = jump, right half = dash; swipe down = slide/stomp.
  let touchY = null;
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    touchY = e.clientY;
    if (x < 0.62) state.press('PointerJump'); else state.press('PointerDash');
  });
  canvas.addEventListener('pointerup', (e) => {
    state.release('PointerJump'); state.release('PointerDash'); state.release('PointerDown');
    if (touchY !== null && e.clientY - touchY > 60) state.press('PointerDown');
    touchY = null;
  });
  return state;
}
