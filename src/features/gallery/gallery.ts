import { createGrid, type Point } from './grid';
import { createMotion } from './motion';
import { bindPan } from './pan';
import { createPreview } from './preview';
import { createThumbnails } from './thumbnails';
import type { Photo } from './photos';

/** Reads the photo list from the page in a random order. */
function readPhotos(root: HTMLElement) {
  const script = root.querySelector('.gallery-photos') as HTMLScriptElement;

  const photos = JSON.parse(script.textContent) as Photo[];

  return photos.sort(() => Math.random() - 0.5);
}

/** Draws the photo grid, then wires up panning, filtering, image previews, and resizing. */
export function mountGallery(root: HTMLElement) {
  const viewport = root.querySelector('.gallery-viewport') as HTMLElement;
  const plane = root.querySelector('.gallery-plane') as HTMLElement;
  const filter = root.querySelector('.gallery-filter') as HTMLElement;

  const photos = readPhotos(root);
  if (!photos.length) return;

  let shown = photos;
  let grid = createGrid(viewport.clientWidth, viewport.clientHeight, shown);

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

    grid = createGrid(width, height, shown);
    draw(motion.position);
  }

  async function select({ target }: MouseEvent) {
    const thumbnail = thumbnails.find(target);
    if (!thumbnail || preview.isOpen) return;

    motion.stop();
    await preview.open(thumbnail);
    resize();
  }

  async function showCollection({ target }: MouseEvent) {
    const button = (target as Element).closest('button');
    if (!button || button.ariaPressed === 'true') return;

    for (const other of filter.querySelectorAll('button')) other.ariaPressed = String(other === button);
    const name = button.textContent.trim();

    plane.removeAttribute('data-ready');

    shown = name === 'All' ? photos : photos.filter(({ collections }) => collections.includes(name));
    grid = createGrid(viewport.clientWidth, viewport.clientHeight, shown);
    motion.reset();
    thumbnails.draw([]);
    draw(motion.position);
    await thumbnails.enter();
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
  filter.addEventListener('click', (event) => void showCollection(event));
  new ResizeObserver(resize).observe(viewport);

  draw(motion.position);
  void thumbnails.enter();
}
