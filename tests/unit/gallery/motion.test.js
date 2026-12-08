import { expect, it, mock } from 'bun:test';
import {
  moveTile,
  photoEdgePoints,
  sweep,
  zoomGeometry,
} from '../../../src/features/gallery/presentation/motion';

it('should start the zoom at the photo’s size and position', () => {
  const tile = { left: 50, top: 100, width: 80, height: 120 };
  const enlarged = { left: 200, top: 50, width: 320, height: 480 };

  expect(zoomGeometry(tile, enlarged)).toEqual({
    x: -270,
    y: -130,
    scaleX: 0.25,
    scaleY: 0.25,
  });
});

const area = {
  left: 0,
  right: 1000,
  top: 0,
  bottom: 650,
  width: 1000,
  height: 650,
};
const photo = {
  left: 350,
  right: 550,
  top: 100,
  bottom: 225,
  width: 200,
  height: 125,
};

it('should slide photos in from the right', () => {
  const { positions } = sweep(photo, area, false, 0);
  expect(positions[0] + photo.left).toBeGreaterThan(area.right);
  expect(positions.at(-1)).toBe(0);
});

it('should slide photos off the left side', () => {
  const { positions } = sweep(photo, area, true, 0);
  expect(positions[0]).toBe(0);
  expect(positions.at(-1) + photo.right).toBeLessThan(area.left);
});

it('should stagger the rows', () => {
  expect(sweep(photo, area, false, 1).options.delay).toBeGreaterThan(
    sweep(photo, area, false, 0).options.delay,
  );
  expect(sweep(photo, area, false, 20).options.delay).toBe(120);
});

it('should straighten photo edges when the photos stop', () => {
  expect(photoEdgePoints(0, 0)).toEqual([]);
});

it('should change how the edges bend when photos move the other way', () => {
  const forward = photoEdgePoints(12, 8);
  expect(forward.some(([x, y]) => x > 0 && x < 100 && y > 0 && y < 100)).toBe(
    true,
  );
  expect(photoEdgePoints(-12, -8)).not.toEqual(forward);
});

it.each([
  ['past the left edge', -300, -100, false],
  ['in from the right when a photo is enlarged', 1100, 1300, true],
])('should slide some photos %s', (_direction, left, right, leaving) => {
  const offscreen = { ...photo, left, right };
  const animate = mock();
  const tile = {
    row: 0,
    element: { getBoundingClientRect: () => offscreen },
    photo: { animate },
  };

  moveTile(tile, area, leaving);

  expect(animate).toHaveBeenCalled();
});
