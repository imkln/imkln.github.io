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
  let stopped = false;
  let vx = 0;
  let vy = 0;

  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;

    drag = event;
    moved = false;
    stopped = event.pointerType === 'touch' && stop();
    vx = vy = 0;
  });

  viewport.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;

    const x = drag.clientX - event.clientX;
    const y = drag.clientY - event.clientY;
    if (!moved && Math.hypot(x, y) < dragThreshold) return;

    if (!moved) {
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

  function release(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (
      event.type === 'pointerup' &&
      event.timeStamp - drag.timeStamp < swipeTimeoutMs &&
      Math.hypot(vx, vy) > minSwipeSpeed
    ) {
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
      if (event.detail && (moved || stopped)) event.stopPropagation();
    },
    { capture: true },
  );

  viewport.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey) return;

      event.preventDefault();

      let unit = 1;
      if (event.deltaMode === 1) unit = 16;
      if (event.deltaMode === 2) unit = viewport.clientHeight;

      const speed = unit * 0.76;
      move(event.deltaX * speed, event.deltaY * speed);
    },
    { passive: false },
  );
}
