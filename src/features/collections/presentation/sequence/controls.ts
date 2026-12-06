type RestoreCollection = (index: number) => void;

export function mountCollectionPointerLabel(stage: HTMLElement) {
  const label = stage.querySelector<HTMLElement>(
    '[data-collection-pointer-label]',
  );
  if (!label) return;

  const hideLabel = () => {
    label.hidden = true;
  };

  stage.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') {
        hideLabel();
        return;
      }

      label.hidden = false;
      const { left, top } = stage.getBoundingClientRect();
      const offset = 17;
      label.style.setProperty(
        '--pointer-x',
        `${String(event.clientX - left + offset)}px`,
      );
      label.style.setProperty(
        '--pointer-y',
        `${String(event.clientY - top + offset)}px`,
      );
    },
    { passive: true },
  );
  stage.addEventListener('pointerleave', hideLabel);
}

function rememberDeparture(collection: HTMLElement, event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  const state: unknown = window.history.state;
  window.history.replaceState(
    {
      ...(typeof state === 'object' && state !== null ? state : {}),
      collectionId: collection.dataset.collection,
    },
    '',
  );
}

function restoreRememberedCollection(
  collections: readonly HTMLElement[],
  restoreCollection: RestoreCollection,
) {
  const state: unknown = window.history.state;
  if (typeof state !== 'object' || state === null || !('collectionId' in state))
    return;

  const index = collections.findIndex(
    (collection) => collection.dataset.collection === state.collectionId,
  );
  if (index >= 0) restoreCollection(index);
}

export function mountCollectionControls(
  collections: readonly HTMLElement[],
  restoreCollection: RestoreCollection,
) {
  collections.forEach((collection) => {
    const link =
      collection.querySelector<HTMLAnchorElement>('.collection-link');
    if (!link) return;
    link.addEventListener('click', (event) => {
      rememberDeparture(collection, event);
    });
  });

  const [navigation] = performance.getEntriesByType('navigation');
  const returning =
    navigation && 'type' in navigation && navigation.type === 'back_forward';

  window.addEventListener('pageshow', (event) => {
    if (event.persisted || returning) {
      window.requestAnimationFrame(() => {
        restoreRememberedCollection(collections, restoreCollection);
      });
    }
  });
}
