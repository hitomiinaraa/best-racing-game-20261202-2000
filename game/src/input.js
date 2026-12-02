// Keyboard and mouse input.
//
// Arrow keys and WASD drive the car. Space or Enter starts a race, P or
// Escape pauses. The mouse clicks the Start and Restart buttons, and
// holding the mouse down during a race steers toward the pointer side
// of the car while accelerating.

export function createInput(canvas, onClick) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseSteer: 0,
    mouseAccelerate: false,
    startPressed: false,
    pausePressed: false,
    pointer: { down: false, x: 0, y: 0 },
  };

  const drivingKeys = {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  window.addEventListener('keydown', (event) => {
    const field = drivingKeys[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) input.startPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) input.pausePressed = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    const field = drivingKeys[event.code];
    if (field) {
      input[field] = false;
      event.preventDefault();
    }
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    input.pointer = { down: true, x: point.x, y: point.y };
    onClick(point.x, point.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.pointer.down) return;
    const point = canvasPoint(event);
    input.pointer.x = point.x;
    input.pointer.y = point.y;
  });
  const release = () => {
    input.pointer.down = false;
    input.mouseSteer = 0;
    input.mouseAccelerate = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  return input;
}

export function updateMouseSteering(input, carScreenX) {
  if (!input.pointer.down) {
    input.mouseSteer = 0;
    input.mouseAccelerate = false;
    return;
  }
  input.mouseAccelerate = true;
  if (input.pointer.x < carScreenX - 12) input.mouseSteer = -1;
  else if (input.pointer.x > carScreenX + 12) input.mouseSteer = 1;
  else input.mouseSteer = 0;
}
