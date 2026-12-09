import { expect, it, mock } from 'bun:test';
import {
  bindPreview,
  cameraGeometry,
} from '../../../src/features/gallery/preview';
import { Element, box, browser } from '../dom';

it('should zoom in and keep the whole photo centered', () => {
  const photo = box(50, 100, 80, 120);
  const area = box(20, 30, 640, 480);
  for (const [frame, expected] of [
    [box(200, 50, 320, 480), { x: 60, y: -260, scale: 4 }],
    [box(200, 50, 500, 240), { x: 290, y: -120, scale: 2 }],
    [box(200, 50, 160, 500), { x: 120, y: 10, scale: 2 }],
  ]) {
    expect(cameraGeometry(photo, frame, area)).toEqual(expected);
  }
});

it('should close the photo once even if you click twice', async () => {
  browser({ window: new EventTarget() });
  const finished = Promise.withResolvers();
  const zoom = { reverse: mock(), cancel: mock(), finished: finished.promise };
  const frame = Object.assign(new Element(), {
    getBoundingClientRect: () => box(0, 0, 320, 480),
  });
  const preview = Object.assign(new Element(), {
    hidden: true,
    querySelector: () => frame,
    getBoundingClientRect: () => box(0, 0, 640, 480),
  });
  const plane = { animate: mock(() => zoom) };
  const onClose = mock();
  const open = bindPreview(preview, plane, {
    onClose,
  });
  const photo = { getBoundingClientRect: () => box(0, 0, 80, 120) };
  open(photo, 2 / 3);
  expect(preview.hidden).toBe(false);
  expect(plane.animate.mock.calls[0][1].duration).toBeGreaterThan(0);

  preview.dispatchEvent(new Event('click'));
  preview.dispatchEvent(new Event('click'));
  expect(zoom.reverse).toHaveBeenCalledTimes(1);
  expect(preview.hidden).toBe(false);
  finished.resolve();
  await new Promise(queueMicrotask);
  expect(zoom.cancel).toHaveBeenCalledTimes(1);
  expect(preview.hidden).toBe(true);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('should keep the open photo in view when you resize the window', async () => {
  const window = new EventTarget();
  class KeyframeEffect {
    setKeyframes = mock();
  }
  browser({ window, KeyframeEffect });

  const finished = Promise.withResolvers();
  const zoom = {
    effect: new KeyframeEffect(),
    reverse() {},
    cancel() {},
    finished: finished.promise,
  };
  let width = 320;
  const frame = {
    style: { setProperty() {} },
    getBoundingClientRect: () => box(0, 0, width, 480),
  };
  const preview = Object.assign(new Element(), {
    querySelector: () => frame,
    getBoundingClientRect: () => box(0, 0, 640, 480),
  });
  const open = bindPreview(
    preview,
    { animate: () => zoom },
    {
      onClose() {},
    },
  );

  open({ getBoundingClientRect: () => box(0, 0, 80, 120) }, 2 / 3);
  width = 160;
  window.dispatchEvent(new Event('resize'));
  expect(zoom.effect.setKeyframes).toHaveBeenCalledWith([
    { transform: 'none' },
    { transform: 'translate(0px,120px) scale(2)' },
  ]);

  preview.dispatchEvent(new Event('click'));
  window.dispatchEvent(new Event('resize'));
  finished.resolve();
  await new Promise(queueMicrotask);
  window.dispatchEvent(new Event('resize'));
  expect(zoom.effect.setKeyframes).toHaveBeenCalledTimes(1);
});
