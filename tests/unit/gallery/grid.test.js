import { describe, expect, it } from 'bun:test';
import { createGrid, rowOffset, thumbnailSize, wrap } from '../../../src/features/gallery/grid';

const photos = [
  { thumbnailUrl: '/portrait.webp', width: 200, height: 300 },
  { thumbnailUrl: '/landscape.webp', width: 1600, height: 900 },
];

function overlaps(first, second) {
  return (
    first.x < second.x + second.width &&
    second.x < first.x + first.width &&
    first.y < second.y + second.height &&
    second.y < first.y + first.height
  );
}

describe('Photo order', () => {
  it('starts a row with each photo before repeating', () => {
    for (const [count, columns] of [
      [12, 4],
      [100, 4],
      [120, 10],
      [121, 10],
    ]) {
      const offset = rowOffset(count, columns);
      const starts = Array.from({ length: count }, (_, row) => wrap(row * offset, count));

      expect(new Set(starts).size, `${count} photos, ${columns} columns`).toBe(count);
    }
  });

  it('alternates the first photo in a two-photo gallery', () => {
    const offset = rowOffset(2, 4);

    expect([0, 1, 2, 3].map((row) => wrap(row * offset, 2))).toEqual([0, 1, 0, 1]);
  });
});

describe('Sizing and spacing', () => {
  it('gives photos equal area without stretching them', () => {
    for (const photo of [...photos, { width: 100, height: 100 }]) {
      const { width, height } = thumbnailSize(100, photo);

      expect(width / height).toBeCloseTo(photo.width / photo.height);
      expect(width * height).toBeCloseTo(100 * 100);
    }
  });

  it('never overlaps photos', () => {
    const cells = createGrid(1280, 800, photos).cellsAt({ x: 0, y: 0 });

    for (const [index, cell] of cells.entries()) {
      expect(cells.slice(index + 1).some((other) => overlaps(cell, other))).toBe(false);
    }
  });

  it('includes cells beyond every edge of the viewport', () => {
    const cells = createGrid(1280, 800, photos).cellsAt({ x: 5000, y: -5000 });

    expect(cells.some(({ x }) => x < 0)).toBe(true);
    expect(cells.some(({ x, width }) => x + width > 1280)).toBe(true);
    expect(cells.some(({ y }) => y < 0)).toBe(true);
    expect(cells.some(({ y, height }) => y + height > 800)).toBe(true);
  });
});
