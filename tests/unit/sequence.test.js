import { expect, it } from 'bun:test';
import {
  collectionPosition,
  measureScroll,
  settleTo,
} from '../../src/features/collections/presentation/sequence/position';

it.each([
  ['should make the first collection active at the start', 0, 0],
  [
    'should keep the previous collection active at the start of a transition',
    0.25,
    0,
  ],
  [
    'should make the next collection active when the transition finishes',
    0.75,
    1,
  ],
  ['should make the last collection active at the end', 3, 3],
])('%s', (_, position, current) => {
  expect(collectionPosition(position, 4)).toEqual({ current });
});

it('should reveal only the neighboring covers during a transition', () => {
  expect(collectionPosition(1.5, 4, 1)).toEqual({
    current: 1,
    transition: { before: 1, after: 2, reveal: 0.5 },
  });
});

it('should keep the current cover until a reverse transition finishes', () => {
  expect(collectionPosition(1.4, 4, 2).current).toBe(2);
  expect(collectionPosition(1.25, 4, 2).current).toBe(1);
});

it('should clear the current cover when scrolling jumps to an unrelated transition', () => {
  expect(collectionPosition(2.5, 4, 0).current).toBeUndefined();
});

it.each([
  ['forward at halfway', 1.5, 1, 1.77],
  ['backward at halfway', 1.5, -1, 1.23],
  ['before halfway going forward', 1.49, 1, undefined],
  ['after halfway going backward', 1.51, -1, undefined],
  ['once the next cover fills the stage', 1.75, 1, undefined],
  ['once the previous cover fills the stage', 1.25, -1, undefined],
  ['without a scroll direction', 1.5, 0, undefined],
])(
  'should choose the settle position %s',
  (_, position, direction, expected) => {
    expect(settleTo(position, direction)).toBe(expected);
  },
);

it('should calculate scroll progress relative to where the sequence starts', () => {
  expect(measureScroll(-600, 3200, 800, 3, 650)).toEqual({
    position: 0.75,
    step: 800,
    start: 50,
  });
});

it.each([
  ['before the sequence', 10, 0],
  ['past the sequence', -2500, 3],
])('should clamp the position %s', (_, top, position) => {
  expect(measureScroll(top, 3200, 800, 3, 0).position).toBe(position);
});
