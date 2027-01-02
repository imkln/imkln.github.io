import { describe, expect, it, mock } from 'bun:test';
import { mountGallery } from '../../../src/features/gallery/gallery';
import { Element, box, browser } from '../dom';

async function gallery({ photoCount = 11, revealing = false } = {}) {
  const zoomDecoded = Promise.withResolvers();
  const loadZoom = mock(() => zoomDecoded.promise);
  const animations = revealing ? [{ finished: Promise.withResolvers().promise }] : [];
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
    getAnimations: () => animations,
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
    thumbnailUrl: `/${index}.webp`,
    imageUrl: `/${index}.jpg`,
    width: index % 2 ? 300 : 400,
    height: 300,
  }));

  const elements = {
    '.gallery-viewport': viewport,
    '.gallery-plane': plane,
    '.gallery-preview': preview,
    '.gallery-filter': new Element(),
    '.gallery-photos': { textContent: JSON.stringify(photos) },
  };

  let resize;
  let pending;
  let time = 0;

  browser({
    KeyframeEffect: class {},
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
        return this.src.endsWith('.jpg') ? loadZoom(this.src) : Promise.resolve();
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

  mountGallery({ querySelector: (selector) => elements[selector] });

  await new Promise(queueMicrotask);

  return {
    plane,
    sources: () => plane.children.map((tile) => tile.children[0].src),
    layout: () => plane.children.map((tile) => `${tile.style.transform} ${tile.children[0].src}`).sort(),
    preview,
    zoomDecoded,
    loadZoom,
    click(target) {
      const event = new Event('click');
      Object.defineProperty(event, 'target', { value: target });
      plane.dispatchEvent(event);
    },
    async close() {
      preview.dispatchEvent(new Event('click'));
      zoom.resolve();
      await new Promise((resolve) => setTimeout(resolve));
    },
    resize(width) {
      viewport.clientWidth = width;
      resize();
    },
    scroll(deltaX, deltaY) {
      viewport.dispatchEvent(Object.assign(new Event('wheel'), { deltaMode: 0, deltaX, deltaY }));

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
  it('restores the same photos when scrolling back', async () => {
    const { plane, layout, scroll } = await gallery();
    const original = layout();

    for (const [x, y] of [
      [2000, 0],
      [0, 2000],
    ]) {
      scroll(x, y);
      expect(layout()).not.toEqual(original);
      expect(plane.children.length).toBeLessThan(original.length * 2);

      scroll(-x, -y);
      expect(layout()).toEqual(original);
    }
  });

  it('leaves the grid empty when there are no photos', async () => {
    const { plane } = await gallery({ photoCount: 0 });
    expect(plane.children).toHaveLength(0);
  });
});

describe('Photo preview', () => {
  it('allows scrolling and opening photos during the entrance animation', async () => {
    const { plane, sources, preview, scroll, click } = await gallery({
      revealing: true,
    });
    const before = sources();

    scroll(2000, 0);
    expect(sources()).not.toEqual(before);

    click(plane.children[0]);
    expect(preview.hidden).toBe(false);

    const paused = sources();
    scroll(2000, 0);
    expect(sources()).toEqual(paused);
  });

  it('resizes the grid after the photo closes', async () => {
    const { plane, resize, close, click } = await gallery();
    const tiles = plane.children.length;
    click(plane.children[0]);

    resize(200);
    expect(plane.children).toHaveLength(tiles);

    await close();
    expect(plane.children.length).toBeLessThan(tiles);
  });

  it('loads the full-size image when a photo opens', async () => {
    const { plane, close, zoomDecoded, loadZoom, click } = await gallery();
    const tile = plane.children[0];
    const photo = tile.children[0];
    const fullSize = photo.src.replace('.webp', '.jpg');
    expect(loadZoom).not.toHaveBeenCalled();

    click(tile);
    click(plane.children[1]);
    expect(loadZoom.mock.calls).toEqual([[fullSize]]);
    expect(tile.children[0]).toBe(photo);

    zoomDecoded.resolve();
    await new Promise(queueMicrotask);
    expect(tile.children[0].src).toBe(fullSize);

    await close();
    expect(tile.children[0]).toBe(photo);
  });
});
