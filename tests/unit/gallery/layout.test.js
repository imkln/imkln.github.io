import { expect, it } from 'bun:test';
import {
  galleryLayout,
  gridPhotoIndex,
  rowStride,
  tileSize,
} from '../../../src/features/gallery/layout';

it('should give every photo a turn at the start of a row', () => {
  for (const [count, columns] of [
    [100, 4],
    [120, 10],
    [121, 10],
  ]) {
    const stride = rowStride(count, columns);
    const starts = Array.from({ length: count }, (_, row) =>
      gridPhotoIndex(0, row, count, stride),
    );
    expect(new Set(starts).size, `${count} photos, ${columns} columns`).toBe(
      count,
    );
  }
});

it('should show every photo by the second row in a small gallery', () => {
  const stride = rowStride(6, 4);
  const firstRows = [0, 1].flatMap((row) =>
    Array.from({ length: 4 }, (_, column) =>
      gridPhotoIndex(column, row, 6, stride),
    ),
  );
  expect(new Set(firstRows).size).toBe(6);
});

it('should alternate which photo starts each row in a two-photo gallery', () => {
  expect(gridPhotoIndex(0, 1, 2, rowStride(2, 4))).toBe(1);
});

it('should give photos equal space without stretching them', () => {
  const square = tileSize(100, 1);
  for (const ratio of [2 / 3, 1, 16 / 9]) {
    const { width, height } = tileSize(100, ratio);
    expect(width / height).toBeCloseTo(ratio);
    expect(width * height).toBeCloseTo(square.width * square.height);
  }
});

it('should leave space between photos', () => {
  const grid = galleryLayout(1280, 800, [2 / 3, 16 / 9]);
  const [portrait, landscape] = grid.sizes;

  expect(grid.columnSpacing).toBeGreaterThan(landscape.width);
  expect(grid.rowSpacing).toBeGreaterThan(portrait.height);
});
