import { bindPan } from './pan';
import { bindPreview } from './preview';
import { galleryLayout, gridPhotoIndex, wrap } from './layout';

interface Tile {
  element: HTMLElement;
  photo: HTMLImageElement;
  index: number;
}

/** Builds the image grid and sets up panning and image previews. */
export function mountGallery(root: HTMLElement) {
  const viewport = root.querySelector('.gallery-viewport') as HTMLElement;
  const plane = root.querySelector('.gallery-plane') as HTMLElement;
  const preview = root.querySelector('.gallery-preview') as HTMLElement;
  const template = root.querySelector('template') as HTMLTemplateElement;

  const photos = [...template.content.querySelectorAll('img')];
  if (!photos.length) return;

  const ratios = photos.map(({ width, height }) => width / height);
  const tiles: Tile[] = [];
  let grid = galleryLayout(viewport.clientWidth, viewport.clientHeight, ratios);

  const position = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  const defaultSmoothing = 112;
  let smoothingMs = defaultSmoothing;
  let frame = 0;
  let previousTime = 0;

  const openPreview = bindPreview(preview, plane, { onClose: resize });

  /** Adds an image to the grid and opens its preview when clicked. */
  function createTile(): Tile {
    const element = document.createElement('div');
    element.className = 'gallery-tile';

    const photo = new Image();
    photo.draggable = false;
    photo.alt = '';

    element.append(photo);
    plane.append(element);

    const tile: Tile = { element, photo, index: -1 };

    element.addEventListener('click', () => {
      const ratio = ratios[tile.index];
      const source = photos[tile.index];
      if (!ratio || !source || !preview.hidden) return;

      stop();
      openPreview(element, ratio, photo, source.dataset.zoom);
    });

    return tile;
  }

  /** Chooses and positions an image in the grid. */
  function placeTile(tile: Tile, column: number, row: number, resized: boolean) {
    const { sizes, stride, columnSpacing, rowSpacing } = grid;
    const index = gridPhotoIndex(column, row, photos.length, stride);
    const size = sizes[index];
    const source = photos[index];
    if (!size || !source) return;

    const { width, height } = size;
    const left = (column + 0.5) * columnSpacing - width / 2 - position.x;
    const top = (row + 0.5) * rowSpacing - height / 2 - position.y;

    const style = tile.element.style;
    style.transform = `translate(${String(left)}px,${String(top)}px)`;

    const changed = tile.index !== index;
    if (!resized && !changed) return;

    style.width = String(width) + 'px';
    style.height = String(height) + 'px';

    if (changed) {
      tile.index = index;
      tile.photo.src = source.src;
    }
  }

  /** Reuses images that move offscreen so you can pan in any direction. */
  function render(resized = false) {
    const { columnSpacing, rowSpacing, columns, rows } = grid;

    const firstColumn = Math.floor(position.x / columnSpacing) - grid.offscreenColumns;
    const firstRow = Math.floor(position.y / rowSpacing) - 1;

    for (let slot = 0; slot < tiles.length; slot++) {
      const column = firstColumn + (slot % columns);
      const row = firstRow + Math.floor(slot / columns);
      const tile = tiles[wrap(row, rows) * columns + wrap(column, columns)];

      if (tile) placeTile(tile, column, row, resized);
    }
  }

  /** Fits the image grid to the window unless an image preview is open. */
  function resize() {
    if (!preview.hidden) return;

    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === grid.width && height === grid.height) return;

    grid = galleryLayout(width, height, ratios);
    layout();
  }

  /** Adds or removes images to fill the grid. */
  function layout() {
    const tileCount = grid.columns * grid.rows;

    while (tiles.length < tileCount) tiles.push(createTile());
    while (tiles.length > tileCount) tiles.pop()?.element.remove();

    render(true);
  }

  /** Moves the image grid toward the target position. */
  function animate(time: number) {
    if (smoothingMs === 0) {
      frame = 0;
      render();
      return;
    }

    const elapsed = previousTime ? Math.max(1, Math.min(32, time - previousTime)) : 16;
    previousTime = time;

    const follow = 1 - Math.exp(-elapsed / smoothingMs);
    position.x += (target.x - position.x) * follow;
    position.y += (target.y - position.y) * follow;

    if (Math.hypot(target.x - position.x, target.y - position.y) < 0.35) {
      Object.assign(position, target);
      frame = previousTime = 0;
    } else {
      frame = requestAnimationFrame(animate);
    }

    render();
  }

  /** Stops the pan at the current position. */
  function stop() {
    if (!frame) return false;

    cancelAnimationFrame(frame);
    frame = previousTime = 0;
    Object.assign(target, position);
    return true;
  }

  /** Adjusts how far to pan. Use zero smoothing for touch input. */
  function move(dx: number, dy: number, smoothing = defaultSmoothing) {
    if (!plane.hasAttribute('data-ready') || !preview.hidden) return;

    target.x += dx;
    target.y += dy;
    smoothingMs = smoothing;

    if (smoothing === 0) Object.assign(position, target);

    if (!frame) frame = requestAnimationFrame(animate);
  }

  /** Animates the visible rows when the gallery opens. */
  async function revealGrid() {
    await Promise.allSettled(tiles.map(({ photo }) => photo.decode()));

    const entering: HTMLElement[] = [];
    const area = viewport.getBoundingClientRect();

    for (const { element } of tiles) {
      const { top, right, bottom, left, height } = element.getBoundingClientRect();

      if (right <= area.left || left >= area.right || bottom <= area.top || top >= area.bottom) {
        continue;
      }

      const row = Math.floor((top + height / 2 - area.top) / grid.rowSpacing);
      element.style.setProperty('--reveal-index', String(Math.max(0, row)));
      element.classList.add('reveal');
      entering.push(element);
    }

    plane.setAttribute('data-ready', '');

    const animations = plane.getAnimations({ subtree: true });
    await Promise.allSettled(animations.map(({ finished }) => finished));

    for (const element of entering) {
      element.classList.remove('reveal');
      element.style.removeProperty('--reveal-index');
    }
  }

  bindPan(viewport, move, stop);
  new ResizeObserver(resize).observe(viewport);

  layout();
  void revealGrid();
}
