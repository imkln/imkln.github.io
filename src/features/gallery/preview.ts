export function cameraGeometry(photo: DOMRect, frame: DOMRect, area: DOMRect) {
  const scale = Math.min(
    frame.width / photo.width,
    frame.height / photo.height,
  );

  return {
    x:
      frame.left +
      frame.width / 2 -
      area.left -
      (photo.left + photo.width / 2 - area.left) * scale,
    y:
      frame.top +
      frame.height / 2 -
      area.top -
      (photo.top + photo.height / 2 - area.top) * scale,
    scale,
  };
}

interface PreviewOptions {
  onClose: () => void;
}

export function bindPreview(
  preview: HTMLElement,
  plane: HTMLElement,
  { onClose }: PreviewOptions,
) {
  const frame = preview.querySelector<HTMLElement>('.gallery-preview-frame');
  if (!frame) throw new Error('Missing gallery preview frame');

  let photo: DOMRect | undefined;
  let zoom: Animation | undefined;

  let restorePhoto: (() => void) | undefined;

  async function loadFullSize(
    tile: HTMLElement,
    thumbnail: HTMLImageElement,
    src: string,
  ) {
    const image = new Image();
    image.draggable = false;
    image.src = src;
    tile.setAttribute('data-zoom', 'loading');

    const restore = () => {
      tile.removeAttribute('data-zoom');
      image.replaceWith(thumbnail);
    };
    restorePhoto = restore;

    try {
      await image.decode();
    } catch {
      // Keep the thumbnail if the full-size image fails.
      if (restorePhoto === restore) tile.removeAttribute('data-zoom');
      return;
    }

    if (restorePhoto !== restore || preview.hasAttribute('data-closing'))
      return;

    thumbnail.replaceWith(image);
    tile.setAttribute('data-zoom', 'open');
  }

  const zoomFrames = (bounds: DOMRect) => {
    const { x, y, scale } = cameraGeometry(
      bounds,
      frame.getBoundingClientRect(),
      preview.getBoundingClientRect(),
    );

    return [
      { transform: 'none' },
      {
        transform: `translate(${String(x)}px,${String(y)}px) scale(${String(scale)})`,
      },
    ];
  };

  const open = (
    tile: HTMLElement,
    ratio: number,
    thumbnail: HTMLImageElement,
    src?: string,
  ) => {
    photo = tile.getBoundingClientRect();
    frame.style.setProperty('--photo-ratio', String(ratio));

    preview.hidden = false;
    preview.setAttribute('data-opening', '');

    zoom = plane.animate(zoomFrames(photo), {
      duration: 750,
      easing: 'ease-in-out',
      fill: 'both',
    });

    if (src) void loadFullSize(tile, thumbnail, src);

    void zoom.finished.then(
      () => {
        preview.removeAttribute('data-opening');
      },
      () => undefined,
    );
  };

  window.addEventListener('resize', () => {
    if (
      photo &&
      !preview.hasAttribute('data-closing') &&
      zoom?.effect instanceof KeyframeEffect
    )
      zoom.effect.setKeyframes(zoomFrames(photo));
  });

  preview.addEventListener('click', () => {
    if (!zoom || preview.hasAttribute('data-closing')) return;

    preview.setAttribute('data-closing', '');
    preview.removeAttribute('data-opening');

    zoom.reverse();
    void zoom.finished
      .catch(() => undefined)
      .then(() => {
        zoom?.cancel();
        zoom = undefined;
        photo = undefined;

        preview.hidden = true;
        preview.removeAttribute('data-closing');

        restorePhoto?.();
        restorePhoto = undefined;
        onClose();
      });
  });

  return open;
}
