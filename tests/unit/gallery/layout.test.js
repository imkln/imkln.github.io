import { describe, expect, it } from 'bun:test';
import { galleryLayout, gridPhotoIndex, rowStride, tileSize } from '../../../src/features/gallery/layout';

describe('Photo order', () => {
  it('starts a row with each photo before repeating', () => {
    for (const [count, columns] of [
      [100, 4],
      [120, 10],
      [121, 10],
    ]) {
      const stride = rowStride(count, columns);
      const starts = Array.from({ length: count }, (_, row) => gridPhotoIndex(0, row, count, stride));
      expect(new Set(starts).size, `${count} photos, ${columns} columns`).toBe(count);
    }
  });

  it('shows every photo in the first two rows of a small gallery', () => {
    const stride = rowStride(6, 4);
    const firstRows = [0, 1].flatMap((row) =>
      Array.from({ length: 4 }, (_, column) => gridPhotoIndex(column, row, 6, stride)),
    );
    expect(new Set(firstRows).size).toBe(6);
  });

  it('alternates the first photo in a two-photo gallery', () => {
    const stride = rowStride(2, 4);
    const starts = [0, 1, 2, 3].map((row) => gridPhotoIndex(0, row, 2, stride));
    expect(starts).toEqual([0, 1, 0, 1]);
  });
});

describe('Sizing and spacing', () => {
  it('gives photos equal area without stretching them', () => {
    const square = tileSize(100, 1);
    for (const ratio of [2 / 3, 1, 16 / 9]) {
      const { width, height } = tileSize(100, ratio);
      expect(width / height).toBeCloseTo(ratio);
      expect(width * height).toBeCloseTo(square.width * square.height);
    }
  });

  it('leaves space between photos', () => {
    const grid = galleryLayout(1280, 800, [2 / 3, 16 / 9]);
    const [portrait, landscape] = grid.sizes;

    expect(grid.columnSpacing).toBeGreaterThan(landscape.width);
    expect(grid.rowSpacing).toBeGreaterThan(portrait.height);
  });
});
