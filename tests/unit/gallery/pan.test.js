import { expect, it, mock } from 'bun:test';
import { bindPan } from '../../../src/features/gallery/pan';

function pan() {
  const viewport = Object.assign(new EventTarget(), {
    clientHeight: 800,
    setPointerCapture: mock(),
    setAttribute: mock(),
    removeAttribute: mock(),
  });
  const move = mock();
  bindPan(viewport, move);

  function send(type, details) {
    const event = Object.assign(new Event(type, { cancelable: true }), details);
    viewport.dispatchEvent(event);
    return event;
  }

  return { send, move, viewport };
}

it('should keep photos still until you start dragging', () => {
  const { send, move, viewport } = pan();
  send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
  send('pointermove', { pointerId: 1, clientX: 3, clientY: 4 });
  send('pointermove', { pointerId: 2, clientX: 10, clientY: 0 });
  expect(move).not.toHaveBeenCalled();

  send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });
  send('pointermove', { pointerId: 1, clientX: 20, clientY: 0 });
  expect(move.mock.calls).toEqual([
    [-9, 0],
    [-9, 0],
  ]);
  expect(viewport.setPointerCapture).toHaveBeenCalledTimes(1);
});

it('should stop dragging photos when the drag ends', () => {
  const { send, move } = pan();
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    move.mockClear();
    send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });
    send(type, { pointerId: 1 });
    send('pointermove', { pointerId: 1, clientX: 20, clientY: 0 });
    expect(move.mock.calls, type).toEqual([[-9, 0]]);
  }
});

it('should keep photos closed when you let go after dragging', () => {
  const { send } = pan();
  for (const distance of [5, 6]) {
    const stopPropagation = mock();
    send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    send('pointermove', { pointerId: 1, clientX: distance, clientY: 0 });
    send('pointerup', { pointerId: 1 });
    send('click', { detail: 1, stopPropagation });
    expect(stopPropagation).toHaveBeenCalledTimes(distance === 5 ? 0 : 1);
  }
});

it('should cancel a drag if you leave the gallery before the photos start moving', () => {
  const { send, move } = pan();
  send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
  send('pointerleave', { pointerId: 1 });
  send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });

  expect(move).not.toHaveBeenCalled();
});

it('should move photos farther when you scroll more', () => {
  const { send, move } = pan();
  for (const [deltaMode, distance] of [
    [0, 0.76],
    [1, 12.16],
    [2, 608],
  ]) {
    move.mockClear();
    const event = send('wheel', { deltaMode, deltaX: -1, deltaY: 1 });
    expect(move.mock.calls).toEqual([[-distance, distance]]);
    expect(event.defaultPrevented).toBe(true);
  }
});
