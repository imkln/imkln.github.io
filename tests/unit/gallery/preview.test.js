import { expect, it, mock } from 'bun:test';
import { createPreview } from '../../../src/features/gallery/preview';
import { Element, box, browser } from '../dom';

function openPreview() {
  const finished = Promise.withResolvers();
  const zoom = { reverse() {}, cancel() {}, finished: finished.promise };
  const frame = Object.assign(new Element(), { getBoundingClientRect: () => box(200, 50, 320, 480) });

  const root = Object.assign(new Element(), {
    hidden: true,
    querySelector: () => frame,
    getBoundingClientRect: () => box(20, 30, 640, 480),
  });
  const plane = Object.assign(new Element(), { animate: mock(() => zoom) });

  browser({
    Image: class {
      decode() {
        return Promise.resolve();
      }
      replaceWith() {}
    },
  });

  const preview = createPreview(root, plane);
  const element = Object.assign(new Element(), { getBoundingClientRect: () => box(50, 100, 80, 120) });

  const thumbnail = { element, image: { replaceWith() {} }, photo: { imageUrl: '/0.jpg', width: 200, height: 300 } };
  const onClose = mock();
  void preview.open(thumbnail).then(onClose);

  return { root, plane, preview, finished, onClose };
}

it('zooms the photo to the center of the preview', () => {
  const { plane } = openPreview();

  expect(plane.style.transformOrigin).toBe('70px 130px');
  expect(plane.animate.mock.calls[0][0][1]).toEqual({ transform: 'translate(270px,130px) scale(4)' });
});

it('closes the photo only once on a double click', async () => {
  const { root, preview, finished, onClose } = openPreview();

  root.dispatchEvent(new Event('click'));
  root.dispatchEvent(new Event('click'));
  expect(preview.isOpen).toBe(true);

  finished.resolve();
  await new Promise((resolve) => setTimeout(resolve));
  expect(preview.isOpen).toBe(false);
  expect(onClose).toHaveBeenCalledTimes(1);
});
