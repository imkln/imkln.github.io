import { expect, it } from 'bun:test';
import {
  galleryLayout,
  gridPhotoIndex,
  rowStride,
  tileSize,
} from '../../../src/features/gallery/presentation/layout';

it.each([
  ['right', 13, 0, 3],
  ['left', -6, 0, 4],
  ['down', 0, 2, 1],
  ['up', 0, -2, 4],
])(
  'should repeat photos when you move %s',
  (_direction, column, row, index) => {
    expect(gridPhotoIndex(column, row, 5, 3)).toBe(index);
  },
);

it.each([
  [100, 4],
  [120, 10],
  [121, 10],
])(
  'should start each row with a different photo until all have been used',
  (count, columns) => {
    const stride = rowStride(count, columns);
    const starts = Array.from({ length: count }, (_, row) =>
      gridPhotoIndex(0, row, count, stride),
    );
    expect(new Set(starts).size).toBe(count);
  },
);

it('should show the remaining photos on the next row in a small gallery', () => {
  const stride = rowStride(6, 4);
  const firstRows = [0, 1].flatMap((row) =>
    Array.from({ length: 4 }, (_, column) =>
      gridPhotoIndex(column, row, 6, stride),
    ),
  );
  expect(new Set(firstRows).size).toBe(6);
});

it('should start each row with the other photo when there are two', () => {
  expect(gridPhotoIndex(0, 1, 2, rowStride(2, 4))).toBe(1);
});

it('should give tall and wide photos equal space', () => {
  const portrait = tileSize(100, 2 / 3);
  const landscape = tileSize(100, 16 / 9);
  expect(portrait.width * portrait.height).toBeCloseTo(
    landscape.width * landscape.height,
  );
});

it('should keep each photo’s original shape', () => {
  for (const ratio of [2 / 3, 1, 16 / 9]) {
    const { width, height } = tileSize(100, ratio);
    expect(width / height).toBeCloseTo(ratio);
  }
});

it('should leave space between photos', () => {
  const grid = galleryLayout(1280, 800, [2 / 3, 16 / 9]);
  const [portrait, landscape] = grid.sizes;

  expect(grid.columnSpacing).toBeGreaterThan(landscape.width);
  expect(grid.rowSpacing).toBeGreaterThan(portrait.height);
});
