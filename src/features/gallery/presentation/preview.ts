import { previewDuration, tileTransform } from './motion';
import type { Tile } from './motion';

const easing = 'cubic-bezier(.55,0,.45,1)';

interface PreviewOptions {
  reducedMotion: MediaQueryList;
  sweep: (leaving: boolean, opener: Tile) => void;
  onClose: () => void;
}

export function bindPreview(
  preview: HTMLElement,
  { reducedMotion, sweep, onClose }: PreviewOptions,
) {
  const photo = preview.querySelector('img');
  if (!photo) throw new Error('Missing gallery preview image');

  let opener: Tile | undefined;
  let zoom: Animation | undefined;

  const open = (tile: Tile, source: HTMLImageElement) => {
    opener = tile;
    const bounds = tile.element.getBoundingClientRect();
    photo.src = source.src;
    photo.style.setProperty(
      '--photo-ratio',
      String(source.width / source.height),
    );

    preview.hidden = false;
    tile.element.setAttribute('data-open', '');
    sweep(true, tile);

    if (!reducedMotion.matches) {
      const start = tileTransform(bounds, photo.getBoundingClientRect());
      zoom = photo.animate([{ transform: start }, { transform: 'none' }], {
        duration: previewDuration,
        easing,
        fill: 'both',
      });
    }
  };

  const close = async () => {
    if (!opener || preview.hasAttribute('data-closing')) return;

    preview.setAttribute('data-closing', '');
    sweep(false, opener);
    if (!reducedMotion.matches) {
      const transform = getComputedStyle(photo).transform;
      zoom?.cancel();
      const end = tileTransform(
        opener.element.getBoundingClientRect(),
        photo.getBoundingClientRect(),
      );
      zoom = photo.animate([{ transform }, { transform: end }], {
        duration: previewDuration,
        easing,
        fill: 'both',
      });
      await zoom.finished.catch(() => undefined);
    }

    opener.element.removeAttribute('data-open');
    preview.hidden = true;
    preview.removeAttribute('data-closing');
    zoom?.cancel();
    zoom = undefined;
    opener = undefined;
    onClose();
  };

  preview.addEventListener('click', () => {
    void close();
  });

  return open;
}
