/** Lets you pan the image grid by dragging, swiping, or scrolling. */
export function bindPan(
  viewport: HTMLElement,
  move: (x: number, y: number, smoothingMs?: number) => void,
  stop: () => boolean,
) {
  const dragThreshold = 6;
  const swipeTimeoutMs = 80;
  const minSwipeSpeed = 0.15;
  const coastMs = 330;

  let drag: PointerEvent | undefined;
  let moved = false;
  let stoppedPan = false;
  let vx = 0;
  let vy = 0;

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;

    drag = event;
    moved = false;
    stoppedPan = event.pointerType === 'touch' && stop();
    vx = 0;
    vy = 0;
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;

    const x = drag.clientX - event.clientX;
    const y = drag.clientY - event.clientY;

    if (!moved) {
      if (Math.hypot(x, y) < dragThreshold) return;

      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-dragging', '');
      moved = true;
    }

    if (event.pointerType === 'touch') {
      const elapsed = Math.max(5, event.timeStamp - drag.timeStamp);
      vx = 0.35 * vx + 0.65 * (x / elapsed);
      vy = 0.35 * vy + 0.65 * (y / elapsed);
      move(x, y, 0);
    } else {
      move(x * 0.9, y * 0.9);
    }

    drag = event;
  });

  /** Ends the drag and keeps the grid moving after a fast swipe. */
  function release(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;

    const pause = event.timeStamp - drag.timeStamp;
    const speed = Math.hypot(vx, vy);

    if (event.type === 'pointerup' && pause < swipeTimeoutMs && speed > minSwipeSpeed) {
      move(vx * coastMs, vy * coastMs, coastMs);
    }

    drag = undefined;
    viewport.removeAttribute('data-dragging');
  }

  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', (event) => {
    if (event.target === viewport) release(event);
  });
  viewport.addEventListener('pointerleave', (event) => {
    if (!moved) release(event);
  });
  viewport.addEventListener(
    'click',
    (event) => {
      if (event.detail && (moved || stoppedPan)) event.stopPropagation();
    },
    { capture: true },
  );
  viewport.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return;

      event.preventDefault();

      let pixelsPerUnit = 1;
      if (event.deltaMode === 1) pixelsPerUnit = 16;
      if (event.deltaMode === 2) pixelsPerUnit = viewport.clientHeight;

      const speed = pixelsPerUnit * 0.76;
      move(event.deltaX * speed, event.deltaY * speed);
    },
    { passive: false },
  );
}
