import type { Photo } from './photos';

export interface Point {
  x: number;
  y: number;
}

export interface Cell extends Point {
  key: string;
  photo: Photo;
  row: number;
  width: number;
  height: number;
}

/** Wraps an index into range, including negative ones. */
export function wrap(value: number, count: number) {
  return ((value % count) + count) % count;
}

/** Finds the largest number that divides both values using Euclid's algorithm. */
function greatestCommonDivisor(a: number, b: number): number {
  return b ? greatestCommonDivisor(b, a % b) : a;
}

/** Starts the next row near the next unshown photo, avoiding common divisors so patterns do not repeat. */
export function rowOffset(count: number, visibleColumns: number) {
  let offset = visibleColumns;
  while (greatestCommonDivisor(offset, count) > 1) offset++;

  return offset;
}

/** Gives every photo the same area. */
export function thumbnailSize(squareSize: number, { width, height }: Photo) {
  const scale = Math.sqrt(width / height);

  return { width: squareSize * scale, height: squareSize / scale };
}

/** Decides which photo goes where for a viewport size. */
export function createGrid(width: number, height: number, photos: readonly Photo[]) {
  const squareSize = Math.max(100, Math.min(200, width * 0.18));
  const sizes = photos.map((photo) => thumbnailSize(squareSize, photo));

  const columnSpacing = Math.max(...sizes.map((size) => size.width)) + Math.max(32, width * 0.075);
  const rowSpacing = Math.max(...sizes.map((size) => size.height)) + Math.max(24, width * 0.035);

  const visibleColumns = Math.ceil(width / columnSpacing);
  const offset = rowOffset(photos.length, visibleColumns);

  function cellAt(column: number, row: number, position: Point): Cell {
    const photoIndex = wrap(column + row * offset, photos.length);
    const photo = photos[photoIndex] as Photo;
    const size = sizes[photoIndex] as { width: number; height: number };

    const x = (column + 0.5) * columnSpacing - size.width / 2 - position.x;
    const y = (row + 0.5) * rowSpacing - size.height / 2 - position.y;

    return { key: `${String(column)},${String(row)},${String(photoIndex)}`, photo, row, x, y, ...size };
  }

  function cellsAt(position: Point) {
    const lastColumn = Math.floor((position.x + width) / columnSpacing) + 1;
    const lastRow = Math.floor((position.y + height) / rowSpacing) + 1;
    const cells: Cell[] = [];

    for (let row = Math.floor(position.y / rowSpacing) - 1; row <= lastRow; row++) {
      for (let column = Math.floor(position.x / columnSpacing) - 1; column <= lastColumn; column++) {
        cells.push(cellAt(column, row, position));
      }
    }

    return cells;
  }

  return { width, height, cellsAt };
}
