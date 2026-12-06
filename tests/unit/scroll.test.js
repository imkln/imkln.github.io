import { expect, it } from 'bun:test';
import { mountScroll } from '../../src/features/collections/presentation/sequence/scroll';

function slide(id) {
  const classes = new Set();
  return {
    hidden: false,
    classes,
    dataset: { collection: id },
    querySelector: () => new EventTarget(),
    style: { setProperty() {} },
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      toggle: (name, enabled) =>
        enabled ? classes.add(name) : classes.delete(name),
    },
  };
}

function withSequence(run, { nativeScrollEnd = true, count = 3 } = {}) {
  const window = Object.assign(new EventTarget(), {
    scrollY: 0,
    history: { state: null },
    scrollTo: (options) => scrolls.push(options),
    requestAnimationFrame: (callback) => frames.push(callback),
    setTimeout(callback) {
      timers.set(++timerId, callback);
      return timerId;
    },
    clearTimeout: (id) => timers.delete(id),
  });
  const document = new EventTarget();
  if (nativeScrollEnd) document.onscrollend = null;
  const scrolls = [];
  const frames = [];
  const timers = new Map();
  let timerId = 0;
  const collections = Array.from({ length: count }, (_, index) =>
    slide(String(index)),
  );
  const stage = {
    ...slide('stage'),
    getBoundingClientRect: () => ({ height: 800 }),
  };
  const sequence = {
    querySelectorAll: () => collections,
    getBoundingClientRect: () => ({
      top: -window.scrollY,
      height: count * 800,
    }),
  };
  const previous = { window: globalThis.window, document: globalThis.document };
  Object.assign(globalThis, { window, document });
  try {
    mountScroll(sequence, stage);
    run({
      window,
      document,
      frames,
      timers,
      scrolls,
      collections,
      scrollTo(y) {
        window.scrollY = y;
        window.dispatchEvent(new Event('scroll'));
      },
    });
  } finally {
    for (const key of ['window', 'document']) {
      if (previous[key] === undefined) delete globalThis[key];
      else globalThis[key] = previous[key];
    }
  }
}

it('should apply scroll changes once per frame and update the active cover', () => {
  withSequence(({ frames, scrollTo, collections }) => {
    scrollTo(320);
    expect(frames).toHaveLength(1);
    frames.shift()();
    expect(collections.map(({ hidden }) => hidden)).toEqual([
      false,
      false,
      true,
    ]);

    scrollTo(800);
    frames.shift()();
    expect(collections.map(({ hidden }) => hidden)).toEqual([
      true,
      false,
      true,
    ]);
    expect(collections[1].classes.has('is-current')).toBe(true);
  });
});

it('should scroll into the next resting position on scroll end', () => {
  withSequence(({ document, scrollTo, scrolls }) => {
    scrollTo(480);
    document.dispatchEvent(new Event('scrollend'));
    expect(scrolls).toEqual([{ top: 616, behavior: 'smooth' }]);
  });
});

it('should replace the idle timer when another scroll event arrives', () => {
  withSequence(
    ({ timers, scrollTo, scrolls }) => {
      scrollTo(420);
      const [firstTimer] = timers.keys();
      scrollTo(480);
      expect(timers.has(firstTimer)).toBe(false);
      expect(timers.size).toBe(1);
      const [settle] = timers.values();
      settle();
      expect(scrolls).toEqual([{ top: 616, behavior: 'smooth' }]);
    },
    { nativeScrollEnd: false },
  );
});

it('should restore the remembered cover at its resting position', () => {
  withSequence(({ window, frames, scrolls, collections }) => {
    window.history.state = { collectionId: '1' };
    window.dispatchEvent(
      Object.assign(new Event('pageshow'), { persisted: true }),
    );
    frames.shift()();
    frames.shift()();
    expect(scrolls).toEqual([{ top: 800, behavior: 'instant' }]);
    expect(collections[1].classes.has('is-restored')).toBe(true);
  });
});

it('should skip scroll setup when there is only one cover', () => {
  withSequence(({ frames }) => expect(frames).toHaveLength(0), { count: 1 });
});

