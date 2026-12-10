import { expect, it, mock } from 'bun:test';
import { mountGallery } from '../../../src/features/gallery/gallery';
import { Element, box, browser } from '../dom';

function gallery({ photoCount = 7 } = {}) {
  const decoded = Promise.withResolvers();
  const zoomDecoded = Promise.withResolvers();
  const loadZoom = mock(() => zoomDecoded.promise);
  const revealed = Promise.withResolvers();
  const zoom = Promise.withResolvers();
  const frame = Object.assign(new Element(), {
    getBoundingClientRect: () => box(100, 80, 440, 330),
  });
  const viewport = Object.assign(new Element(), {
    clientWidth: 640,
    clientHeight: 480,
    getBoundingClientRect() {
      return box(0, 0, this.clientWidth, this.clientHeight);
    },
  });
  const plane = Object.assign(new Element(), {
    getAnimations: () => [{ finished: revealed.promise }],
    animate: mock(() => ({
      reverse() {},
      cancel() {},
      finished: zoom.promise,
    })),
  });
  const preview = Object.assign(new Element(), {
    hidden: true,
    querySelector: () => frame,
    getBoundingClientRect: () => viewport.getBoundingClientRect(),
  });
  const photos = Array.from({ length: photoCount }, (_, index) => ({
    src: `/${index}.jpg`,
    dataset: { zoom: `/${index}-zoom.webp` },
    width: index % 2 ? 300 : 400,
    height: 300,
  }));
  const template = { content: { querySelectorAll: () => photos } };
  const root = {
    querySelector: (selector) =>
      ({
        '.gallery-viewport': viewport,
        '.gallery-plane': plane,
        '.gallery-preview': preview,
        template,
      })[selector],
  };
  let resize;
  let pending;
  let time = 0;
  browser({
    window: new EventTarget(),
    document: {
      createElement: () =>
        Object.assign(new Element(), {
          getBoundingClientRect() {
            const [left, top] = this.style.transform
              .match(/-?[\d.]+/g)
              .map(Number);
            return box(
              left,
              top,
              parseFloat(this.style.width),
              parseFloat(this.style.height),
            );
          },
        }),
    },
    Image: class {
      replaceWith(image) {
        if (!this.parent) return;
        const { children } = this.parent;
        children[children.indexOf(this)] = image;
        image.parent = this.parent;
        this.parent = undefined;
      }

      decode() {
        return this.src.endsWith('-zoom.webp')
          ? loadZoom(this.src)
          : decoded.promise;
      }
    },
    ResizeObserver: class {
      constructor(callback) {
        resize = callback;
      }
      observe() {}
    },
    requestAnimationFrame: (callback) => {
      pending = callback;
      return 1;
    },
    cancelAnimationFrame: () => {
      pending = undefined;
    },
  });
  mountGallery(root);

  function step() {
    const draw = pending;
    pending = undefined;
    draw?.((time += 16));
    return Boolean(draw);
  }

  return {
    plane,
    preview,
    decoded,
    zoomDecoded,
    loadZoom,
    revealed,
    zoom,
    resize(width) {
      viewport.clientWidth = width;
      resize();
    },
    scroll(deltaX, deltaY) {
      viewport.dispatchEvent(
        Object.assign(new Event('wheel'), { deltaMode: 0, deltaX, deltaY }),
      );
    },
    step,
    finishScroll() {
      for (let frame = 0; pending && frame < 100; frame++) step();
      expect(pending).toBeUndefined();
    },
  };
}

it('should repeat photos when you scroll in any direction', async () => {
  const { plane, decoded, revealed, scroll, finishScroll } = gallery();
  const tiles = [...plane.children];
  decoded.resolve();
  revealed.resolve();
  await new Promise(queueMicrotask);

  for (const [x, y, source] of [
    [2000, 0, '/1.jpg'],
    [-2000, 0, '/6.jpg'],
    [0, 2000, '/5.jpg'],
    [0, -2000, '/2.jpg'],
  ]) {
    scroll(x, y);
    finishScroll();
    expect(plane.children).toHaveLength(tiles.length);
    expect(plane.children.every((tile, index) => tile === tiles[index])).toBe(
      true,
    );
    const first = plane.children
      .map((tile) => {
        const { left, top, width, height } = tile.getBoundingClientRect();
        return {
          x: left + width / 2,
          y: top + height / 2,
          src: tile.children[0].src,
        };
      })
      .filter(({ x, y }) => x >= 0 && x < 640 && y >= 0 && y < 480)
      .sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x)[0];
    expect(first?.src).toBe(source);
    scroll(-x, -y);
    finishScroll();
  }
});

it('should let you scroll and open a photo while photos are still appearing', async () => {
  const { plane, preview, decoded, revealed, zoom, scroll, step } = gallery();
  scroll(20, 0);
  expect(step()).toBe(false);
  decoded.resolve();
  await new Promise(queueMicrotask);

  const tile = plane.children.find((element) =>
    element.classList.has('reveal'),
  );
  expect(tile).toBeDefined();
  const before = tile.style.transform;
  scroll(20, 0);
  expect(step()).toBe(true);
  expect(tile.style.transform).not.toBe(before);
  expect(tile.classList.has('reveal')).toBe(true);

  const position = tile.style.transform;
  tile.dispatchEvent(new Event('click'));
  expect(preview.hidden).toBe(false);
  expect(step()).toBe(false);
  scroll(20, 0);
  expect(step()).toBe(false);
  revealed.resolve();
  await new Promise(queueMicrotask);
  expect(tile.classList.has('reveal')).toBe(false);

  preview.dispatchEvent(new Event('click'));
  zoom.resolve();
  await new Promise(queueMicrotask);
  expect(preview.hidden).toBe(true);
  expect(tile.style.transform).toBe(position);
});

it('should resize the gallery after you close a photo', async () => {
  const { plane, preview, decoded, revealed, zoom, resize } = gallery();
  decoded.resolve();
  revealed.resolve();
  await new Promise(queueMicrotask);
  const tiles = plane.children.length;
  plane.children[0].dispatchEvent(new Event('click'));

  resize(200);
  expect(plane.children).toHaveLength(tiles);
  preview.dispatchEvent(new Event('click'));
  zoom.resolve();
  await new Promise(queueMicrotask);
  expect(plane.children.length).toBeLessThan(tiles);
});

it('should ease photos into place when you scroll', async () => {
  const { plane, decoded, revealed, scroll, step, finishScroll } = gallery();
  decoded.resolve();
  revealed.resolve();
  await new Promise(queueMicrotask);
  const tile = plane.children[0];
  const left = () => Number(tile.style.transform.match(/-?[\d.]+/)[0]);
  const start = left();

  scroll(25, 0);
  step();
  expect(left()).toBeLessThan(start);
  expect(left()).toBeGreaterThan(start - 19);

  finishScroll();
  expect(left()).toBeCloseTo(start - 19);
  expect(step()).toBe(false);
});

it('should show an empty gallery when there are no photos', () => {
  const { plane, scroll, step } = gallery({ photoCount: 0 });
  scroll(20, 20);
  expect(plane.children).toHaveLength(0);
  expect(step()).toBe(false);
});

it('should load the full-size image when you zoom in', async () => {
  const { plane, preview, decoded, revealed, zoom, zoomDecoded, loadZoom } =
    gallery();
  decoded.resolve();
  revealed.resolve();
  await new Promise(queueMicrotask);

  const tile = plane.children[0];
  const photo = tile.children[0];
  const original = photo.src;
  const fullSize = original.replace('.jpg', '-zoom.webp');
  expect(loadZoom).not.toHaveBeenCalled();

  tile.dispatchEvent(new Event('click'));
  expect(preview.hidden).toBe(false);
  plane.children[1].dispatchEvent(new Event('click'));
  expect(loadZoom.mock.calls).toEqual([[fullSize]]);
  expect(photo.src).toBe(original);
  zoomDecoded.resolve();
  await new Promise(queueMicrotask);
  expect(preview.hidden).toBe(false);
  expect(tile.children[0].src).toBe(fullSize);

  preview.dispatchEvent(new Event('click'));
  expect(tile.children[0].src).toBe(fullSize);
  zoom.resolve();
  await new Promise(queueMicrotask);
  expect(tile.children[0]).toBe(photo);
  expect(tile.children[0].src).toBe(original);
});
