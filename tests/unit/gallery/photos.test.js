import { expect, it } from 'bun:test';
import { getGalleryPhotos } from '../../../src/features/gallery/data/photos';

it('should sort photos by filename', () => {
  const photo = (src) => ({ src, width: 1280, height: 720, format: 'jpg' });
  const images = {
    '/src/assets/gallery/z-lake.jpg': photo('/assets/last.jpg'),
    '/src/assets/gallery/a-shore.jpg': photo('/assets/first.jpg'),
    '/src/assets/gallery/m-ice.jpg': photo('/assets/middle.jpg'),
  };

  expect(getGalleryPhotos(images).map(({ src }) => src)).toEqual([
    '/assets/first.jpg',
    '/assets/middle.jpg',
    '/assets/last.jpg',
  ]);
});
