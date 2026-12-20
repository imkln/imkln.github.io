import { expect, it, mock } from 'bun:test';
import {
  bindPreview,
  cameraGeometry,
} from '../../../src/features/gallery/preview';
import { Element, box, browser } from '../dom';

it('fits the whole photo in the center of the preview', () => {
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

it('closes the photo only once on a double click', async () => {
  browser({ window: new EventTarget() });
  const finished = Promise.withResolvers();
  const zoom = { reverse() {}, cancel() {}, finished: finished.promise };
  const frame = Object.assign(new Element(), {
    getBoundingClientRect: () => box(0, 0, 320, 480),
  });
  const preview = Object.assign(new Element(), {
    hidden: true,
    querySelector: () => frame,
    getBoundingClientRect: () => box(0, 0, 640, 480),
  });
  const plane = { animate: () => zoom };
  const onClose = mock();
  const open = bindPreview(preview, plane, { onClose });
  const photo = { getBoundingClientRect: () => box(0, 0, 80, 120) };
  open(photo, 2 / 3);
  expect(preview.hidden).toBe(false);

  preview.dispatchEvent(new Event('click'));
  preview.dispatchEvent(new Event('click'));
  expect(preview.hidden).toBe(false);
  finished.resolve();
  await new Promise(queueMicrotask);
  expect(preview.hidden).toBe(true);
  expect(onClose).toHaveBeenCalledTimes(1);
});
