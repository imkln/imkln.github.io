export function bindPan(
  viewport: HTMLElement,
  move: (x: number, y: number) => void,
) {
  let drag: { id: number; x: number; y: number } | undefined;
  let moved = false;

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    moved = false;
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;

    const x = drag.x - event.clientX;
    const y = drag.y - event.clientY;
    if (!moved && Math.hypot(x, y) < 6) return;

    if (!moved) {
      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-dragging', '');
      moved = true;
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    move(x * 0.9, y * 0.9);
  });

  function release(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    viewport.removeAttribute('data-dragging');
  }

  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', release);
  viewport.addEventListener('pointerleave', (event) => {
    if (!moved) release(event);
  });

  viewport.addEventListener(
    'click',
    (event) => {
      if (event.detail && moved) event.stopPropagation();
    },
    { capture: true },
  );

  viewport.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? viewport.clientHeight
            : 1;
      move(event.deltaX * unit * 0.76, event.deltaY * unit * 0.76);
    },
    { passive: false },
  );
}
