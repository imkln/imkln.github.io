import { createGrid, type Point } from './grid';
import { createMotion } from './motion';
import { bindPan } from './pan';
import { createPreview } from './preview';
import { createThumbnails } from './thumbnails';
import type { Photo } from './photos';

/** Reads the photo list from the page. */
function readPhotos(root: HTMLElement) {
  const script = root.querySelector('.gallery-photos') as HTMLScriptElement;

  return JSON.parse(script.textContent) as Photo[];
}

/** Draws the photo grid, then wires up panning, image previews, and resizing. */
export function mountGallery(root: HTMLElement) {
  const viewport = root.querySelector('.gallery-viewport') as HTMLElement;
  const plane = root.querySelector('.gallery-plane') as HTMLElement;

  const photos = readPhotos(root);
  if (!photos.length) return;

  let grid = createGrid(viewport.clientWidth, viewport.clientHeight, photos);

  const thumbnails = createThumbnails(plane);
  const preview = createPreview(root.querySelector('.gallery-preview') as HTMLElement, plane);

  function draw(position: Point) {
    thumbnails.draw(grid.cellsAt(position));
  }

  const motion = createMotion(draw);

  function resize() {
    if (preview.isOpen) {
      preview.reframe();
      return;
    }

    const { clientWidth: width, clientHeight: height } = viewport;
    if (width === grid.width && height === grid.height) return;

    grid = createGrid(width, height, photos);
    draw(motion.position);
  }

  async function select({ target }: MouseEvent) {
    const thumbnail = thumbnails.find(target);
    if (!thumbnail || preview.isOpen) return;

    motion.stop();
    await preview.open(thumbnail);
    resize();
  }

  function whenBrowsing(pan: (x: number, y: number) => void) {
    return (x: number, y: number) => {
      if (plane.hasAttribute('data-ready') && !preview.isOpen) pan(x, y);
    };
  }

  bindPan(viewport, {
    move: whenBrowsing(motion.move),
    glide: whenBrowsing(motion.glide),
    coast: whenBrowsing(motion.coast),
    stop: motion.stop,
  });
  plane.addEventListener('click', (event) => void select(event));
  new ResizeObserver(resize).observe(viewport);

  draw(motion.position);
  void thumbnails.enter();
}
