import { expect, it, spyOn } from 'bun:test';
import {
  mountCollectionControls,
  mountCollectionPointerLabel,
} from '../../src/features/collections/presentation/sequence/controls';

function dispatch(target, type, properties) {
  target.dispatchEvent(Object.assign(new Event(type), properties));
}

it('should position the pointer label for a mouse and hide it for touch or leave', () => {
  const styles = new Map();
  const label = {
    hidden: true,
    style: { setProperty: (key, value) => styles.set(key, value) },
  };
  const stage = Object.assign(new EventTarget(), {
    querySelector: () => label,
    getBoundingClientRect: () => ({ left: 10, top: 20 }),
  });
  mountCollectionPointerLabel(stage);

  const mouse = { pointerType: 'mouse', clientX: 60, clientY: 90 };
  dispatch(stage, 'pointermove', mouse);
  expect(label.hidden).toBe(false);
  expect([...styles]).toEqual([
    ['--pointer-x', '67px'],
    ['--pointer-y', '87px'],
  ]);

  dispatch(stage, 'pointermove', { pointerType: 'touch' });
  expect(label.hidden).toBe(true);
  dispatch(stage, 'pointermove', mouse);
  dispatch(stage, 'pointerleave');
  expect(label.hidden).toBe(true);
});

it('should remember which collection you opened so the page can show it again', () => {
  const link = new EventTarget();
  const history = {
    state: { unrelated: true },
    replaceState(state) {
      this.state = state;
    },
  };
  const window = Object.assign(new EventTarget(), {
    history,
    requestAnimationFrame: (callback) => callback(),
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const navigation = spyOn(performance, 'getEntriesByType').mockReturnValue([]);
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: window,
  });
  try {
    const restored = [];
    mountCollectionControls(
      [
        { dataset: { collection: 'first' }, querySelector: () => null },
        { dataset: { collection: 'second' }, querySelector: () => link },
      ],
      (index) => restored.push(index),
    );

    dispatch(link, 'click', { button: 0, metaKey: true });
    expect(history.state).toEqual({ unrelated: true });
    dispatch(link, 'click', { button: 0 });
    expect(history.state).toEqual({ unrelated: true, collectionId: 'second' });

    dispatch(window, 'pageshow', { persisted: false });
    expect(restored).toEqual([]);
    dispatch(window, 'pageshow', { persisted: true });
    expect(restored).toEqual([1]);

    history.state = { collectionId: 'missing' };
    dispatch(window, 'pageshow', { persisted: true });
    expect(restored).toEqual([1]);
  } finally {
    navigation.mockRestore();
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete globalThis.window;
  }
});
