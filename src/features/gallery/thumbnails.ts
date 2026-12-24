import { reveal } from '../../shared/styles/reveal';
import type { Cell } from './grid';
import type { Photo } from './photos';

export interface Thumbnail {
  element: HTMLElement;
  image: HTMLImageElement;
  photo: Photo;
}

/** Shows a thumbnail for each grid cell. */
export function createThumbnails(plane: HTMLElement) {
  const thumbnails = new Map<string, Thumbnail>();

  function addThumbnail({ key, photo, row }: Cell) {
    const element = document.createElement('div');
    element.className = 'gallery-tile';
    element.style.setProperty('--reveal-index', String(Math.max(0, row)));

    const image = new Image();
    image.draggable = false;
    image.src = photo.thumbnailUrl;

    element.append(image);
    plane.append(element);

    const thumbnail = { element, image, photo };
    thumbnails.set(key, thumbnail);
    return thumbnail;
  }

  function draw(cells: readonly Cell[]) {
    const keys = new Set(cells.map(({ key }) => key));

    for (const [key, { element }] of thumbnails) {
      if (keys.has(key)) continue;

      element.remove();
      thumbnails.delete(key);
    }

    for (const cell of cells) {
      const { style } = (thumbnails.get(cell.key) ?? addThumbnail(cell)).element;
      style.transform = `translate(${String(cell.x)}px,${String(cell.y)}px)`;
      style.width = `${String(cell.width)}px`;
      style.height = `${String(cell.height)}px`;
    }
  }

  function find(target: EventTarget | null) {
    return [...thumbnails.values()].find(({ element }) => element.contains(target as Node | null));
  }

  async function enter() {
    const entering = [...thumbnails.values()];
    await Promise.allSettled(entering.map(({ image }) => image.decode()));

    plane.setAttribute('data-ready', '');
    const elements = entering.map(({ element }) => element);
    await reveal(plane, elements);
  }

  return { draw, find, enter };
}
