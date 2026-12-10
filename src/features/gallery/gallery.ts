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
  const position = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  let restorePhoto: (() => void) | undefined;
  const openPreview = bindPreview(preview, plane, {
    onClose() {
      restorePhoto?.();
      restorePhoto = undefined;
      layout();
    },
  });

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

      cancelAnimationFrame(frame);
      frame = previousTime = 0;
      Object.assign(target, position);
      openPreview(element, ratio);

      const zoomSource = source.dataset.zoom;
      if (!zoomSource) return;

      const fullSize = new Image();
      fullSize.draggable = false;
      fullSize.src = zoomSource;
      element.setAttribute('data-zoom', 'loading');
      const restore = () => {
        element.removeAttribute('data-zoom');
        fullSize.replaceWith(photo);
      };
      restorePhoto = restore;
      void fullSize
        .decode()
        .then(
          () => fullSize,
          () => undefined,
        )
        .then((image) => {
          if (restorePhoto !== restore) return;
          if (image && !preview.hasAttribute('data-closing'))
            photo.replaceWith(image);
          element.setAttribute('data-zoom', 'open');
        });
    });

    return tile;
  }

  function render(resized = false) {
    if (!grid) return;
    const {
      sizes,
      columnSpacing,
      rowSpacing,
      offscreenColumns,
      columns,
      rows,
      stride,
    } = grid;
    const firstColumn =
      Math.floor(position.x / columnSpacing) - offscreenColumns;
    const firstRow = Math.floor(position.y / rowSpacing) - 1;

    for (let slot = 0; slot < tiles.length; slot++) {
      const column = firstColumn + (slot % columns);
      const row = firstRow + Math.floor(slot / columns);
      const tile = tiles[wrap(row, rows) * columns + wrap(column, columns)];
      const index = gridPhotoIndex(column, row, photos.length, stride);
      const size = sizes[index];
      const source = photos[index];
      if (!tile || !size || !source) continue;

      const { width, height } = size;
      const left =
        column * columnSpacing - position.x + (columnSpacing - width) / 2;
      const top = row * rowSpacing - position.y + (rowSpacing - height) / 2;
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
  }

  function layout() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === grid?.width && height === grid.height) return;

    grid = galleryLayout(width, height, ratios);
    const tileCount = grid.columns * grid.rows;
    while (tiles.length < tileCount) tiles.push(createTile());
    while (tiles.length > tileCount) tiles.pop()?.element.remove();
    render(true);
  }

  function animate(time: number) {
    const elapsed = previousTime
      ? Math.max(1, Math.min(32, time - previousTime))
      : 16;
    previousTime = time;

    const follow = 1 - Math.exp(-elapsed / 112);
    const dx = (target.x - position.x) * follow;
    const dy = (target.y - position.y) * follow;
    position.x += dx;
    position.y += dy;

    if (Math.hypot(target.x - position.x, target.y - position.y) < 0.35) {
      Object.assign(position, target);
      frame = previousTime = 0;
    } else {
      frame = requestAnimationFrame(animate);
    }
    render();
  }

  function move(dx: number, dy: number) {
    if (!plane.hasAttribute('data-ready') || !preview.hidden) return;
    target.x += dx;
    target.y += dy;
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

  bindPan(viewport, move);
  new ResizeObserver(() => {
    if (preview.hidden) layout();
  }).observe(viewport);

  layout();
  void Promise.allSettled(tiles.map(({ photo }) => photo.decode())).then(
    revealGrid,
  );
}
