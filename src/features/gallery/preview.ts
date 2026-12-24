import type { Thumbnail } from './thumbnails';

interface Session {
  thumbnail: Thumbnail;
  image: HTMLImageElement;
  bounds: DOMRect;
  zoom: Animation;
  closed: () => void;
}

/** Zooms in on one photo and back out. */
export function createPreview(preview: HTMLElement, plane: HTMLElement) {
  const frame = preview.querySelector('.gallery-preview-frame') as HTMLElement;
  let session: Session | undefined;

  function isClosing() {
    return preview.getAttribute('data-state') === 'closing';
  }

  function zoomFrames(photo: DOMRect) {
    const area = preview.getBoundingClientRect();
    const target = frame.getBoundingClientRect();

    const originX = photo.left + photo.width / 2;
    const originY = photo.top + photo.height / 2;
    plane.style.transformOrigin = `${String(originX - area.left)}px ${String(originY - area.top)}px`;

    const x = target.left + target.width / 2 - originX;
    const y = target.top + target.height / 2 - originY;
    const scale = target.width / photo.width;

    return [{ transform: 'none' }, { transform: `translate(${String(x)}px,${String(y)}px) scale(${String(scale)})` }];
  }

  async function loadImage(current: Session) {
    const { thumbnail, image } = current;
    image.src = thumbnail.photo.imageUrl;
    thumbnail.element.setAttribute('data-image', 'loading');

    try {
      await image.decode();
    } catch {
      if (session === current) thumbnail.element.removeAttribute('data-image');
      return;
    }

    if (session !== current || isClosing()) return;

    thumbnail.image.replaceWith(image);
    thumbnail.element.setAttribute('data-image', 'open');
  }

  function open(thumbnail: Thumbnail) {
    const bounds = thumbnail.element.getBoundingClientRect();
    const { width, height } = thumbnail.photo;
    frame.style.setProperty('--photo-ratio', String(width / height));

    preview.hidden = false;
    preview.setAttribute('data-state', 'opening');

    const zoom = plane.animate(zoomFrames(bounds), { duration: 750, easing: 'ease-in-out', fill: 'both' });
    const image = new Image();
    image.draggable = false;
    const settle = () => {
      if (!isClosing()) preview.removeAttribute('data-state');
    };
    void zoom.finished.then(settle, () => undefined);

    return new Promise<void>((closed) => {
      session = { thumbnail, image, bounds, zoom, closed };
      void loadImage(session);
    });
  }

  function reframe() {
    if (!session || isClosing()) return;

    if (session.zoom.effect instanceof KeyframeEffect) session.zoom.effect.setKeyframes(zoomFrames(session.bounds));
  }

  function finishClose({ thumbnail, image, zoom, closed }: Session) {
    zoom.cancel();
    session = undefined;

    preview.hidden = true;
    preview.removeAttribute('data-state');

    thumbnail.element.removeAttribute('data-image');
    image.replaceWith(thumbnail.image);
    closed();
  }

  function close() {
    const current = session;
    if (!current || isClosing()) return;

    preview.setAttribute('data-state', 'closing');
    current.zoom.reverse();

    const finish = () => {
      finishClose(current);
    };
    void current.zoom.finished.then(finish, finish);
  }

  preview.addEventListener('click', close);

  return {
    get isOpen() {
      return !preview.hidden;
    },
    open,
    reframe,
  };
}
