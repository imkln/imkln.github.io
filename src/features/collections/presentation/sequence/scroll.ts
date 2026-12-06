import { mountCollectionControls } from './controls';
import {
  clampProgress,
  collectionPosition,
  measureScroll,
  settleTo,
} from './position';

const SCROLL_IDLE_MS = 180;
const CURVE_SEGMENTS = 24;

function curvedEdge(reveal: number) {
  const edge = 100 * (1 - reveal);
  const bow = Math.min(9 * Math.sin(Math.PI * reveal), edge);
  const points = Array.from({ length: CURVE_SEGMENTS + 1 }, (_, index) => {
    const across = index / CURVE_SEGMENTS;
    const height = edge - bow * Math.sin(Math.PI * across);
    return `${(100 * across).toFixed(2)}% ${height.toFixed(2)}%`;
  });
  return `polygon(${points.join(', ')}, 100% 100%, 0 100%)`;
}

function paintCollection(
  collection: HTMLElement,
  drift: number,
  scale: number,
  transition = 'none',
  copyOpacity = 1,
) {
  collection.style.setProperty('--collection-drift', `${String(drift)}cqh`);
  collection.style.setProperty('--collection-scale', String(scale));
  collection.style.setProperty('--collection-transition', transition);
  collection.style.setProperty(
    '--collection-copy-opacity',
    String(copyOpacity),
  );
}

function paintCollections(
  stage: HTMLElement,
  collections: readonly HTMLElement[],
  { current, transition }: ReturnType<typeof collectionPosition>,
) {
  stage.classList.toggle('is-transitioning', Boolean(transition));
  const edge = transition ? curvedEdge(transition.reveal) : 'none';
  collections.forEach((collection, index) => {
    collection.hidden = transition
      ? index !== transition.before && index !== transition.after
      : index !== current;
    collection.classList.toggle('is-current', index === current);
    if (collection.hidden) {
      collection.classList.remove('is-restored');
      return;
    }

    if (!transition) paintCollection(collection, 0, 1);
    else {
      const { before, reveal } = transition;
      const remaining = 1 - reveal;
      if (index === before) {
        paintCollection(
          collection,
          -2.2 * reveal,
          1 + 0.052 * reveal,
          'none',
          1 - clampProgress(reveal / 0.28),
        );
      } else {
        paintCollection(
          collection,
          3 * remaining,
          1 + 0.07 * remaining,
          edge,
          clampProgress((reveal - 0.82) / 0.18),
        );
      }
    }
  });
}

function watchScrollEnd(settle: () => void) {
  const nativeScrollEnd = 'onscrollend' in document;
  if (nativeScrollEnd) {
    document.addEventListener('scrollend', settle);
    return;
  }

  let timer: number | undefined;
  window.addEventListener(
    'scroll',
    () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SCROLL_IDLE_MS);
    },
    { passive: true },
  );
}

export function mountScroll(sequence: HTMLElement, stage: HTMLElement) {
  const collections = [
    ...sequence.querySelectorAll<HTMLElement>('[data-collection]'),
  ];
  if (collections.length < 2) return;

  const intervals = collections.length - 1;
  let frame: number | undefined;
  let direction = 0;
  let previousScrollY = window.scrollY;

  let current: number | undefined = 0;
  const readScroll = () => {
    const { top, height } = sequence.getBoundingClientRect();
    return measureScroll(
      top,
      height,
      stage.getBoundingClientRect().height,
      intervals,
      window.scrollY,
    );
  };
  const paint = (position: number) => {
    const state = collectionPosition(position, collections.length, current);
    current = state.current;
    paintCollections(stage, collections, state);
  };

  const schedulePaint = () => {
    frame ??= window.requestAnimationFrame(() => {
      frame = undefined;
      const { position } = readScroll();
      paint(position);
    });
  };

  const restoreCollection = (index: number) => {
    const { step, start } = readScroll();
    collections[index]?.classList.add('is-restored');
    window.scrollTo({ top: start + index * step, behavior: 'instant' });
    paint(index);
  };

  function settle() {
    const { position, step, start } = readScroll();
    const target = settleTo(position, direction);
    if (target !== undefined) {
      window.scrollTo({
        top: start + target * step,
        behavior: 'smooth',
      });
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      const scrollY = window.scrollY;
      if (scrollY !== previousScrollY)
        direction = Math.sign(scrollY - previousScrollY);
      previousScrollY = scrollY;
      schedulePaint();
    },
    { passive: true },
  );

  window.addEventListener('resize', schedulePaint, { passive: true });
  watchScrollEnd(settle);
  mountCollectionControls(collections, restoreCollection);
  schedulePaint();
}
