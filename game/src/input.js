/**
 * JEWELGARDEN - Keyboard + mouse input manager.
 */

export function createInput(canvas) {
  const held = {
    up: false,
    down: false,
    left: false,
    right: false
  };

  const mouse = {
    x: 0,
    y: 0,
    down: false
  };

  const queues = {
    start: false,
    restart: false,
    pause: false,
    hint: false,
    next: false,
    mode: false
  };

  let lastKeyAxis = null; // 'v' or 'h'
  let lastKeyDir = null; // 'up', 'down', 'left', 'right'

  const updateKeyHeld = (code, key, isDown) => {
    let handled = false;
    if (code === 'ArrowUp' || key === 'w' || key === 'W') {
      held.up = isDown;
      if (isDown) {
        lastKeyAxis = 'v';
        lastKeyDir = 'up';
      } else if (lastKeyDir === 'up') {
        if (held.down) {
          lastKeyDir = 'down';
        } else if (held.left) {
          lastKeyAxis = 'h';
          lastKeyDir = 'left';
        } else if (held.right) {
          lastKeyAxis = 'h';
          lastKeyDir = 'right';
        } else {
          lastKeyAxis = null;
          lastKeyDir = null;
        }
      }
      handled = true;
    } else if (code === 'ArrowDown' || key === 's' || key === 'S') {
      held.down = isDown;
      if (isDown) {
        lastKeyAxis = 'v';
        lastKeyDir = 'down';
      } else if (lastKeyDir === 'down') {
        if (held.up) {
          lastKeyDir = 'up';
        } else if (held.left) {
          lastKeyAxis = 'h';
          lastKeyDir = 'left';
        } else if (held.right) {
          lastKeyAxis = 'h';
          lastKeyDir = 'right';
        } else {
          lastKeyAxis = null;
          lastKeyDir = null;
        }
      }
      handled = true;
    } else if (code === 'ArrowLeft' || key === 'a' || key === 'A') {
      held.left = isDown;
      if (isDown) {
        lastKeyAxis = 'h';
        lastKeyDir = 'left';
      } else if (lastKeyDir === 'left') {
        if (held.right) {
          lastKeyDir = 'right';
        } else if (held.up) {
          lastKeyAxis = 'v';
          lastKeyDir = 'up';
        } else if (held.down) {
          lastKeyAxis = 'v';
          lastKeyDir = 'down';
        } else {
          lastKeyAxis = null;
          lastKeyDir = null;
        }
      }
      handled = true;
    } else if (code === 'ArrowRight' || key === 'd' || key === 'D') {
      held.right = isDown;
      if (isDown) {
        lastKeyAxis = 'h';
        lastKeyDir = 'right';
      } else if (lastKeyDir === 'right') {
        if (held.left) {
          lastKeyDir = 'left';
        } else if (held.up) {
          lastKeyAxis = 'v';
          lastKeyDir = 'up';
        } else if (held.down) {
          lastKeyAxis = 'v';
          lastKeyDir = 'down';
        } else {
          lastKeyAxis = null;
          lastKeyDir = null;
        }
      }
      handled = true;
    }
    return handled;
  };

  const handleKeyDown = (e) => {
    const code = e.code;
    const key = e.key;

    if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'Space' || key === ' ') {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (updateKeyHeld(code, key, true)) {
      return;
    }

    // Actions
    if (code === 'Enter' || key === 'Enter' || code === 'Space' || key === ' ') {
      queues.start = true;
    } else if (key === 'r' || key === 'R' || code === 'KeyR') {
      queues.restart = true;
    } else if (key === 'p' || key === 'P' || code === 'KeyP' || code === 'Escape' || key === 'Escape') {
      queues.pause = true;
    } else if (key === 'h' || key === 'H' || code === 'KeyH') {
      queues.hint = true;
    } else if (key === 'n' || key === 'N' || code === 'KeyN') {
      queues.next = true;
    } else if (key === 'm' || key === 'M' || code === 'KeyM') {
      queues.mode = true;
    }
  };

  const handleKeyUp = (e) => {
    updateKeyHeld(e.code, e.key, false);
  };

  let clicked = false;
  let clickPos = null;

  const updateMouseCoords = (e) => {
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
  };

  const handleMouseDown = (e) => {
    mouse.down = true;
    updateMouseCoords(e);
    clicked = true;
    clickPos = { x: mouse.x, y: mouse.y };
  };

  const handleMouseMove = (e) => {
    updateMouseCoords(e);
  };

  const handleMouseUp = (e) => {
    mouse.down = false;
    updateMouseCoords(e);
  };

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }

  if (canvas && typeof canvas.addEventListener === 'function') {
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
  }

  return {
    held,
    dir() {
      const u = held.up;
      const d = held.down;
      const l = held.left;
      const r = held.right;

      if (!u && !d && !l && !r) return { dx: 0, dy: 0 };

      // Most recent axis/direction wins or resolve conflicts
      if (lastKeyDir === 'up' && u) return { dx: 0, dy: -1 };
      if (lastKeyDir === 'down' && d) return { dx: 0, dy: 1 };
      if (lastKeyDir === 'left' && l) return { dx: -1, dy: 0 };
      if (lastKeyDir === 'right' && r) return { dx: 1, dy: 0 };

      // Fallbacks if lastKeyDir not set or inactive
      if (lastKeyAxis === 'v') {
        if (u) return { dx: 0, dy: -1 };
        if (d) return { dx: 0, dy: 1 };
      } else if (lastKeyAxis === 'h') {
        if (l) return { dx: -1, dy: 0 };
        if (r) return { dx: 1, dy: 0 };
      }

      if (u) return { dx: 0, dy: -1 };
      if (d) return { dx: 0, dy: 1 };
      if (l) return { dx: -1, dy: 0 };
      if (r) return { dx: 1, dy: 0 };

      return { dx: 0, dy: 0 };
    },
    consume(action) {
      if (Object.prototype.hasOwnProperty.call(queues, action)) {
        const val = queues[action];
        queues[action] = false;
        return val;
      }
      return false;
    },
    consumeClick() {
      if (clicked) {
        clicked = false;
        const res = clickPos;
        clickPos = null;
        return res;
      }
      return null;
    },
    get mouse() {
      return mouse;
    }
  };
}
