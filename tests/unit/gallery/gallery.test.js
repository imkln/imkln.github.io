import { describe, expect, it, mock } from 'bun:test';
import { mountGallery } from '../../../src/features/gallery/gallery';
import { Element, box, browser } from '../dom';

async function gallery({ photoCount = 11, revealing = false } = {}) {
  const zoomDecoded = Promise.withResolvers();
  const loadZoom = mock(() => zoomDecoded.promise);
  const revealed = Promise.withResolvers();
  if (!revealing) revealed.resolve();
  const zoom = Promise.withResolvers();
  const frame = new Element();
  frame.getBoundingClientRect = () => box(100, 80, 440, 330);

  const viewport = Object.assign(new Element(), {
    clientWidth: 640,
    clientHeight: 480,
    getBoundingClientRect() {
      return box(0, 0, this.clientWidth, this.clientHeight);
    },
  });
  const plane = Object.assign(new Element(), {
    getAnimations: () => [{ finished: revealed.promise }],
    animate: () => ({
      reverse() {},
      cancel() {},
      finished: zoom.promise,
    }),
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
          getBoundingClientRect: () => box(0, 0, 160, 120),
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
          : Promise.resolve();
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

  await new Promise(queueMicrotask);

  return {
    plane,
    sources: () => plane.children.map((tile) => tile.children[0].src),
    preview,
    zoomDecoded,
    loadZoom,
    async close() {
      preview.dispatchEvent(new Event('click'));
      zoom.resolve();
      await new Promise(queueMicrotask);
    },
    resize(width) {
      viewport.clientWidth = width;
      resize();
    },
    scroll(deltaX, deltaY) {
      viewport.dispatchEvent(
        Object.assign(new Event('wheel'), { deltaMode: 0, deltaX, deltaY }),
      );

      for (let frame = 0; pending && frame < 100; frame++) {
        const draw = pending;
        pending = undefined;
        time += 16;
        draw(time);
      }
    },
  };
}

describe('Photo grid', () => {
  it('reuses tiles and restores the original photos when scrolling back', async () => {
    const { plane, sources, scroll } = await gallery();
    const tiles = [...plane.children];
    const original = sources();

    for (const [x, y] of [
      [2000, 0],
      [0, 2000],
    ]) {
      scroll(x, y);
      expect(sources()).not.toEqual(original);
      expect(plane.children.every((tile, index) => tile === tiles[index])).toBe(
        true,
      );

      scroll(-x, -y);
      expect(sources()).toEqual(original);
    }
  });

  it('leaves the grid empty when there are no photos', async () => {
    const { plane } = await gallery({ photoCount: 0 });
    expect(plane.children).toHaveLength(0);
  });
});

describe('Photo preview', () => {
  it('allows scrolling and opening photos during the entrance animation', async () => {
    const { plane, sources, preview, scroll } = await gallery({
      revealing: true,
    });
    const before = sources();

    scroll(2000, 0);
    expect(sources()).not.toEqual(before);

    plane.children[0].dispatchEvent(new Event('click'));
    expect(preview.hidden).toBe(false);

    const paused = sources();
    scroll(2000, 0);
    expect(sources()).toEqual(paused);
  });

  it('resizes the grid after the photo closes', async () => {
    const { plane, resize, close } = await gallery();
    const tiles = plane.children.length;
    plane.children[0].dispatchEvent(new Event('click'));

    resize(200);
    expect(plane.children).toHaveLength(tiles);

    await close();
    expect(plane.children.length).toBeLessThan(tiles);
  });

  it('loads the full-size image when a photo opens', async () => {
    const { plane, close, zoomDecoded, loadZoom } = await gallery();
    const tile = plane.children[0];
    const photo = tile.children[0];
    const fullSize = photo.src.replace('.jpg', '-zoom.webp');
    expect(loadZoom).not.toHaveBeenCalled();

    tile.dispatchEvent(new Event('click'));
    plane.children[1].dispatchEvent(new Event('click'));
    expect(loadZoom.mock.calls).toEqual([[fullSize]]);
    expect(tile.children[0]).toBe(photo);

    zoomDecoded.resolve();
    await new Promise(queueMicrotask);
    expect(tile.children[0].src).toBe(fullSize);

    await close();
    expect(tile.children[0]).toBe(photo);
  });
});
