// input.js — keyboard + mouse: thrust keys, click-to-fly, scan on Space.
export function createInput(canvas, onScan, onLaunch, onRestart, onClickTarget) {
  const keys = new Set();
  const mouse = { x: 0, y: 0 };

  const isThrustKey = (code) =>
    code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
    code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight';

  window.addEventListener('keydown', (e) => {
    if (isThrustKey(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    } else if (e.code === 'Space') {
      onScan();
      e.preventDefault();
    } else if (e.code === 'Enter') {
      onLaunch();
    } else if (e.code === 'KeyR') {
      onRestart();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onClickTarget(x, y);
  });

  return { keys, mouse };
}
