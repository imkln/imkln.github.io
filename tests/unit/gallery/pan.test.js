import { describe, expect, it, mock } from 'bun:test';
import { bindPan } from '../../../src/features/gallery/pan';

function pan(pointerType = 'mouse') {
  const viewport = Object.assign(new EventTarget(), {
    clientHeight: 800,
    setPointerCapture() {},
    setAttribute() {},
    removeAttribute() {},
  });

  const controls = { move: mock(), glide: mock(), coast: mock(), stop: mock(() => false) };
  bindPan(viewport, controls);

  const pointer = { pointerType, pointerId: 1, button: 0, clientX: 0, clientY: 0 };

  function send(type, details = {}) {
    const event = new Event(type, { cancelable: true });
    viewport.dispatchEvent(Object.assign(event, pointer, details));
  }

  return { send, ...controls };
}

describe('Dragging', () => {
  it('ignores small movements before a drag starts', () => {
    const { send, glide } = pan();

    send('pointerdown');
    send('pointermove', { clientX: 3, clientY: 4 });
    send('pointermove', { pointerId: 2, clientX: 10 });
    expect(glide).not.toHaveBeenCalled();

    send('pointermove', { clientX: 10 });
    send('pointermove', { clientX: 20 });
    expect(glide).toHaveBeenCalledTimes(2);
  });

  it('stops tracking movement when a drag ends', () => {
    const { send, glide } = pan();

    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      glide.mockClear();
      send('pointerdown');
      send('pointermove', { clientX: 10 });
      send(type);
      send('pointermove', { clientX: 20 });
      expect(glide, type).toHaveBeenCalledTimes(1);
    }
  });

  it('prevents a drag from opening a photo', () => {
    const { send } = pan();

    for (const distance of [5, 6]) {
      const stopPropagation = mock();
      send('pointerdown');
      send('pointermove', { clientX: distance });
      send('pointerup');
      send('click', { detail: 1, stopPropagation });
      expect(stopPropagation).toHaveBeenCalledTimes(distance === 5 ? 0 : 1);
    }
  });

  it('cancels a pending drag when the pointer leaves the gallery', () => {
    const { send, glide } = pan();

    send('pointerdown');
    send('pointerleave');
    send('pointermove', { clientX: 10 });

    expect(glide).not.toHaveBeenCalled();
  });
});

describe('Touch gestures', () => {
  it('moves photos the same distance as the finger', () => {
    const { send, move } = pan('touch');

    send('pointerdown', { clientX: 200, clientY: 100 });
    send('pointermove', { clientX: 100, clientY: 50 });

    expect(move).toHaveBeenCalledWith(100, 50);
  });

  it('keeps moving in the swipe direction after release', () => {
    const { send, coast } = pan('touch');

    send('pointerdown', { clientX: 200 });
    send('pointermove', { clientX: 100 });

    send('pointerup');
    expect(coast.mock.calls[0][0]).toBeGreaterThan(0);
  });
});

describe('Mouse wheel', () => {
  it('converts wheel input from pixels, lines and pages', () => {
    const { send, glide } = pan();

    for (const deltaMode of [0, 1, 2]) {
      send('wheel', { deltaMode, deltaX: -1, deltaY: 1 });
    }

    const [pixel, line, page] = glide.mock.calls;
    expect(pixel[1]).toBeGreaterThan(0);
    expect(line[1]).toBeGreaterThan(pixel[1]);
    expect(page[1]).toBeGreaterThan(line[1]);
    for (const [x, y] of glide.mock.calls) expect(x).toBe(-y);
  });
});
