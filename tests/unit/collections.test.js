import { expect, it } from 'bun:test';
import { getCollections } from '../../src/features/collections/data/collections';

const page = { title: 'Photography', viewCollection: 'View collection' };
const cover = { src: '/cover.jpg', width: 1280, height: 720, format: 'jpg' };
const mist = { ...cover, src: '/mist.jpg' };
const assets = {
  '/src/content/collections/covers/ice.jpg': cover,
  '/src/content/collections/covers/mist.jpg': mist,
};
const entries = [
  {
    id: 'blue-ice',
    title: 'Blue Ice',
    description: 'Ice on water.',
    date: '2026-01-02',
    cover: 'ice.jpg',
  },
  {
    id: 'early-light',
    title: 'Early Light',
    description: 'A ridge in mist.',
    date: '2026-11-05',
    cover: 'mist.jpg',
  },
];

it('should sort collections newest first', () => {
  const collections = getCollections(entries, page, assets);
  expect(collections.map(({ id }) => id)).toEqual(['early-light', 'blue-ice']);
});

it('should keep record order when dates match', () => {
  const sameDate = entries.map((entry) => ({ ...entry, date: '2026-01-01' }));
  expect(getCollections(sameDate, page, assets).map(({ id }) => id)).toEqual([
    'blue-ice',
    'early-light',
  ]);
});

it('should number the collections with padded counts', () => {
  expect(
    getCollections(entries, page, assets).map(
      ({ sequenceLabel }) => sequenceLabel,
    ),
  ).toEqual(['01/02', '02/02']);
});

it('should resolve a cover by filename', () => {
  const [collection] = getCollections([entries[0]], page, assets);
  expect(collection.cover).toBe(cover);
});

it('should pass through the title styling for a new collection', () => {
  const entry = {
    ...entries[0],
    id: 'new-collection',
    titleStyle: {
      '--title-font': 'Georgia',
      '--title-x': '20%',
      '--narrow-title-y': '30%',
    },
  };
  expect(getCollections([entry], page, assets)[0].titleStyle).toEqual({
    '--title-font': 'Georgia',
    '--title-x': '20%',
    '--narrow-title-y': '30%',
  });
});

it('should format a collection date for display', () => {
  const [collection] = getCollections([entries[0]], page, assets);
  expect(collection.dateLabel).toBe('01/02/2026');
});

it('should build the collection link and destination', () => {
  const [collection] = getCollections([entries[0]], page, assets);
  expect(collection).toMatchObject({
    linkLabel: 'View collection: Blue Ice',
    destination: '/collections/blue-ice/',
  });
});

it('should build the collection page title', () => {
  const [collection] = getCollections([entries[0]], page, assets);
  expect(collection.pageTitle).toBe('Blue Ice | Photography');
});

it('should report a missing cover by collection and filename', () => {
  expect(() => getCollections([entries[1]], page, {})).toThrow(
    'Missing cover for "early-light": mist.jpg',
  );
});
