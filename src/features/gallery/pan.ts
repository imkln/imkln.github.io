export interface PanControls {
  move: (x: number, y: number) => void;
  glide: (x: number, y: number) => void;
  coast: (x: number, y: number) => void;
  stop: () => boolean;
}

const dragThresholdPx = 6;
const swipeTimeoutMs = 80;
const minSwipePxPerMs = 0.15;

/** Pans on wheel and trackpad scrolling. */
function bindWheel(viewport: HTMLElement, { glide }: PanControls) {
  function scroll(event: WheelEvent) {
    if (event.ctrlKey) return;
    event.preventDefault();

    let pixelsPerUnit = 1;
    if (event.deltaMode === 1) pixelsPerUnit = 16;
    if (event.deltaMode === 2) pixelsPerUnit = viewport.clientHeight;

    const speed = pixelsPerUnit * 0.75;
    glide(event.deltaX * speed, event.deltaY * speed);
  }

  viewport.addEventListener('wheel', scroll);
}

/** Pans on dragging and swiping. */
function bindDrag(viewport: HTMLElement, { move, glide, coast, stop }: PanControls) {
  const velocity = { x: 0, y: 0 };

  let last: PointerEvent | undefined;
  let dragged = false;
  let stoppedPan = false;

  function press(event: PointerEvent) {
    if (event.button !== 0 || last) return;

    last = event;
    dragged = false;
    stoppedPan = event.pointerType === 'touch' && stop();
    velocity.x = velocity.y = 0;
  }

  function drag(event: PointerEvent) {
    if (!last || event.pointerId !== last.pointerId) return;

    const x = last.clientX - event.clientX;
    const y = last.clientY - event.clientY;

    if (!dragged) {
      if (Math.hypot(x, y) < dragThresholdPx) return;

      viewport.setPointerCapture(event.pointerId);
      viewport.setAttribute('data-dragging', '');
      dragged = true;
    }

    if (event.pointerType === 'touch') {
      const elapsed = Math.max(5, event.timeStamp - last.timeStamp);
      velocity.x = 0.35 * velocity.x + 0.65 * (x / elapsed);
      velocity.y = 0.35 * velocity.y + 0.65 * (y / elapsed);
      move(x, y);
    } else {
      glide(x * 0.9, y * 0.9);
    }

    last = event;
  }

  function release(event: PointerEvent) {
    if (!last || last.pointerId !== event.pointerId) return;

    const swiped = event.type === 'pointerup' && event.timeStamp - last.timeStamp < swipeTimeoutMs;
    if (swiped && Math.hypot(velocity.x, velocity.y) > minSwipePxPerMs) coast(velocity.x, velocity.y);

    last = undefined;
    viewport.removeAttribute('data-dragging');
  }

  function loseCapture(event: PointerEvent) {
    if (event.target === viewport) release(event);
  }

  function leave(event: PointerEvent) {
    if (!dragged) release(event);
  }

  function blockClick(event: MouseEvent) {
    if (event.detail && (dragged || stoppedPan)) event.stopPropagation();
  }

  viewport.addEventListener('pointerdown', press);
  viewport.addEventListener('pointermove', drag);
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', loseCapture);
  viewport.addEventListener('pointerleave', leave);
  viewport.addEventListener('click', blockClick, { capture: true });
}

/** Listens for all pan input. */
export function bindPan(viewport: HTMLElement, controls: PanControls) {
  bindDrag(viewport, controls);
  bindWheel(viewport, controls);
}
