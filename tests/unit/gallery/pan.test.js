import { describe, expect, it, mock } from 'bun:test';
import { bindPan } from '../../../src/features/gallery/pan';

function pan() {
  const viewport = Object.assign(new EventTarget(), {
    clientHeight: 800,
    setPointerCapture() {},
    setAttribute() {},
    removeAttribute() {},
  });
  const move = mock();
  bindPan(viewport, move, () => false);

  function send(type, details) {
    const event = Object.assign(new Event(type, { cancelable: true }), details);
    viewport.dispatchEvent(event);
    return event;
  }

  return { send, move };
}

describe('Dragging', () => {
  it('ignores small movements before a drag starts', () => {
    const { send, move } = pan();
    send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    send('pointermove', { pointerId: 1, clientX: 3, clientY: 4 });
    send('pointermove', { pointerId: 2, clientX: 10, clientY: 0 });
    expect(move).not.toHaveBeenCalled();

    send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });
    send('pointermove', { pointerId: 1, clientX: 20, clientY: 0 });
    expect(move).toHaveBeenCalledTimes(2);
  });

  it('stops tracking movement when a drag ends', () => {
    const { send, move } = pan();
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      move.mockClear();
      send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
      send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });
      send(type, { pointerId: 1 });
      send('pointermove', { pointerId: 1, clientX: 20, clientY: 0 });
      expect(move, type).toHaveBeenCalledTimes(1);
    }
  });

  it('prevents a drag from opening a photo', () => {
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

  it('cancels a pending drag when the pointer leaves the gallery', () => {
    const { send, move } = pan();
    send('pointerdown', { button: 0, pointerId: 1, clientX: 0, clientY: 0 });
    send('pointerleave', { pointerId: 1 });
    send('pointermove', { pointerId: 1, clientX: 10, clientY: 0 });

    expect(move).not.toHaveBeenCalled();
  });
});

describe('Touch gestures', () => {
  it('moves photos the same distance as the finger', () => {
    const { send, move } = pan();
    const touch = { pointerType: 'touch', pointerId: 1, button: 0 };

    send('pointerdown', { ...touch, clientX: 200, clientY: 100 });
    send('pointermove', { ...touch, clientX: 100, clientY: 50 });

    expect(move).toHaveBeenCalledWith(100, 50, 0);
  });

  it('keeps moving in the swipe direction after release', () => {
    const { send, move } = pan();
    const touch = {
      pointerType: 'touch',
      pointerId: 1,
      button: 0,
      clientY: 100,
    };

    send('pointerdown', { ...touch, clientX: 200 });
    send('pointermove', { ...touch, clientX: 100 });
    move.mockClear();

    send('pointerup', touch);

    expect(move.mock.calls[0][0]).toBeGreaterThan(0);
  });
});

describe('Mouse wheel', () => {
  it('converts wheel input from pixels, lines and pages', () => {
    const { send, move } = pan();
    for (const deltaMode of [0, 1, 2]) {
      send('wheel', { deltaMode, deltaX: -1, deltaY: 1 });
    }

    const [pixel, line, page] = move.mock.calls;
    expect(pixel[1]).toBeGreaterThan(0);
    expect(line[1]).toBeGreaterThan(pixel[1]);
    expect(page[1]).toBeGreaterThan(line[1]);
    for (const [x, y] of move.mock.calls) expect(x).toBe(-y);
  });
});
