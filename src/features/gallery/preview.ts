/** Calculates how far to move and zoom the grid to fit the photo in the preview. */
export function cameraGeometry(photo: DOMRect, frame: DOMRect, area: DOMRect) {
  const scale = Math.min(frame.width / photo.width, frame.height / photo.height);

  const photoX = photo.left - area.left + photo.width / 2;
  const photoY = photo.top - area.top + photo.height / 2;
  const frameX = frame.left - area.left + frame.width / 2;
  const frameY = frame.top - area.top + frame.height / 2;

  return {
    x: frameX - photoX * scale,
    y: frameY - photoY * scale,
    scale,
  };
}

/** Sets up the image preview and returns the function that opens it. */
export function bindPreview(preview: HTMLElement, plane: HTMLElement, { onClose }: { onClose: () => void }) {
  const frame = preview.querySelector('.gallery-preview-frame') as HTMLElement;

  let photo: DOMRect | undefined;
  let zoom: Animation | undefined;
  let restorePhoto: (() => void) | undefined;

  /** Replaces the thumbnail only if the full image loads while its preview is open. */
  async function loadFullSize(tile: HTMLElement, thumbnail: HTMLImageElement, src: string) {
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
      if (restorePhoto === restore) tile.removeAttribute('data-zoom');
      return;
    }

    if (restorePhoto !== restore || preview.hasAttribute('data-closing')) {
      return;
    }

    thumbnail.replaceWith(image);
    tile.setAttribute('data-zoom', 'open');
  }

  /** Defines the start and end of the zoom for the current window size. */
  function zoomFrames(bounds: DOMRect) {
    const { x, y, scale } = cameraGeometry(bounds, frame.getBoundingClientRect(), preview.getBoundingClientRect());

    return [{ transform: 'none' }, { transform: `translate(${String(x)}px,${String(y)}px) scale(${String(scale)})` }];
  }

  /** Zooms in on the selected photo while the full image loads. */
  function open(tile: HTMLElement, ratio: number, thumbnail: HTMLImageElement, src?: string) {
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
  }

  window.addEventListener('resize', () => {
    if (photo && !preview.hasAttribute('data-closing') && zoom?.effect instanceof KeyframeEffect) {
      zoom.effect.setKeyframes(zoomFrames(photo));
    }
  });

  /** Returns to the image grid after the preview zooms out. */
  function finishClose() {
    zoom?.cancel();
    zoom = undefined;
    photo = undefined;

    preview.hidden = true;
    preview.removeAttribute('data-closing');

    restorePhoto?.();
    restorePhoto = undefined;
    onClose();
  }

  preview.addEventListener('click', () => {
    if (!zoom || preview.hasAttribute('data-closing')) return;

    preview.setAttribute('data-closing', '');
    preview.removeAttribute('data-opening');

    zoom.reverse();
    void zoom.finished.then(finishClose, finishClose);
  });

  return open;
}
