import { bindPan } from './pan';
import { bindPreview } from './preview';
import { galleryLayout, gridPhotoIndex, wrap } from './layout';

interface Tile {
  element: HTMLElement;
  photo: HTMLImageElement;
  index: number;
}

export function mountGallery(root: HTMLElement) {
  const elements = {
    viewport: root.querySelector<HTMLElement>('.gallery-viewport'),
    plane: root.querySelector<HTMLElement>('.gallery-plane'),
    preview: root.querySelector<HTMLElement>('.gallery-preview'),
    template: root.querySelector('template'),
  };

  if (
    !elements.viewport ||
    !elements.plane ||
    !elements.preview ||
    !elements.template
  )
    return;

  const { viewport, plane, preview, template } = elements;
  const photos = [...template.content.querySelectorAll('img')];
  if (!photos.length) return;

  const ratios = photos.map(({ width, height }) => width / height);
  const tiles: Tile[] = [];
  let grid: ReturnType<typeof galleryLayout> | undefined;

  let frame = 0;
  let previousTime = 0;
  const desktopSmoothing = 112;
  let smoothingMs = desktopSmoothing;

  const position = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  // Keep panning separate from the plane's zoom animation.
  const touchGrid =
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
      ? document.createElement('div')
      : null;

  if (touchGrid) plane.append(touchGrid);

  const openPreview = bindPreview(preview, plane, { onClose: layout });

  function createTile(): Tile {
    const element = document.createElement('div');
    element.className = 'gallery-tile';

    const photo = new Image();
    photo.draggable = false;
    photo.alt = '';

    element.append(photo);
    (touchGrid ?? plane).append(element);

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

  function placeTile(
    tile: Tile,
    column: number,
    row: number,
    resized: boolean,
  ) {
    if (!grid) return;

    const { sizes, stride, columnSpacing, rowSpacing } = grid;
    const index = gridPhotoIndex(column, row, photos.length, stride);
    const size = sizes[index];
    const source = photos[index];
    if (!size || !source) return;

    const { width, height } = size;
    const x = touchGrid ? 0 : position.x;
    const y = touchGrid ? 0 : position.y;
    const left = column * columnSpacing - x + (columnSpacing - width) / 2;
    const top = row * rowSpacing - y + (rowSpacing - height) / 2;
    tile.element.style.transform = `translate(${String(left)}px,${String(top)}px)`;

    const changed = tile.index !== index;
    if (resized || changed) {
      tile.element.style.width = `${String(width)}px`;
      tile.element.style.height = `${String(height)}px`;
    }

    if (changed) {
      tile.index = index;
      tile.photo.src = source.src;
    }
  }

  function render(resized: boolean) {
    if (!grid) return;

    const { columnSpacing, rowSpacing } = grid;

    if (touchGrid) {
      // Each row starts the same sequence of photos one stride further along.
      const row = Math.floor(position.y / rowSpacing);
      const x = wrap(
        position.x + row * grid.stride * columnSpacing,
        photos.length * columnSpacing,
      );
      const y = wrap(position.y, rowSpacing);

      touchGrid.style.transform = `translate3d(${String(-x)}px, ${String(-y)}px, 0)`;
      return;
    }

    const { columns, rows } = grid;
    const firstColumn =
      Math.floor(position.x / columnSpacing) - grid.offscreenColumns;
    const firstRow = Math.floor(position.y / rowSpacing) - 1;

    for (let slot = 0; slot < tiles.length; slot++) {
      const column = firstColumn + (slot % columns);
      const row = firstRow + Math.floor(slot / columns);
      const tile = tiles[wrap(row, rows) * columns + wrap(column, columns)];

      if (tile) placeTile(tile, column, row, resized);
    }
  }

  function layout() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === grid?.width && height === grid.height) return;

    grid = galleryLayout(width, height, ratios);
    let { columns, rows } = grid;

    if (touchGrid) {
      columns = photos.length + Math.ceil(width / grid.columnSpacing);
      rows = Math.ceil(height / grid.rowSpacing) + 1;
    }

    const tileCount = columns * rows;

    while (tiles.length < tileCount) tiles.push(createTile());
    while (tiles.length > tileCount) tiles.pop()?.element.remove();

    if (touchGrid) {
      tiles.forEach((tile, index) => {
        placeTile(tile, index % columns, Math.floor(index / columns), true);
      });
    }

    render(true);
  }

  function animate(time: number) {
    if (smoothingMs === 0) {
      frame = 0;
      render(false);
      return;
    }

    const elapsed = previousTime
      ? Math.max(1, Math.min(32, time - previousTime))
      : 16;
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

    render(false);
  }

  function stop() {
    if (!frame) return false;

    cancelAnimationFrame(frame);
    frame = previousTime = 0;
    Object.assign(target, position);
    return true;
  }

  function move(dx: number, dy: number, smoothing = desktopSmoothing) {
    if (!plane.hasAttribute('data-ready') || !preview.hidden) return;

    target.x += dx;
    target.y += dy;
    smoothingMs = smoothing;

    if (smoothing === 0) Object.assign(position, target);

    if (!frame) frame = requestAnimationFrame(animate);
  }

  async function revealGrid() {
    const entering: HTMLElement[] = [];

    if (grid) {
      const area = viewport.getBoundingClientRect();

      for (const { element } of tiles) {
        const { top, right, bottom, left, height } =
          element.getBoundingClientRect();

        if (
          right <= area.left ||
          left >= area.right ||
          bottom <= area.top ||
          top >= area.bottom
        )
          continue;

        const row = Math.floor((top + height / 2 - area.top) / grid.rowSpacing);
        element.style.setProperty('--reveal-index', String(Math.max(0, row)));
        element.classList.add('reveal');
        entering.push(element);
      }
    }

    plane.setAttribute('data-ready', '');

    await Promise.allSettled(
      plane.getAnimations({ subtree: true }).map(({ finished }) => finished),
    );

    for (const element of entering) {
      element.classList.remove('reveal');
      element.style.removeProperty('--reveal-index');
    }
  }

  bindPan(viewport, move, stop);

  new ResizeObserver(() => {
    if (preview.hidden) layout();
  }).observe(viewport);

  layout();

  void Promise.allSettled(tiles.map(({ photo }) => photo.decode())).then(
    revealGrid,
  );
}
