import { expect, it } from 'bun:test';
import { getGalleryPhotos } from '../../../src/features/gallery/photos';

it('tags each photo with its collections', () => {
  const photo = (src) => ({ src, width: 1280, height: 720, format: 'jpg' });
  const images = {
    '/src/assets/gallery/z-lake.jpg': photo('/assets/last.jpg'),
    '/src/assets/gallery/a-shore.jpg': photo('/assets/first.jpg'),
    '/src/assets/gallery/m-ice.jpg': photo('/assets/middle.jpg'),
  };

  const photos = getGalleryPhotos(images, { Ice: ['m-ice.jpg'] });

  expect(photos.map(({ image, collections }) => [image.src, collections])).toEqual([
    ['/assets/last.jpg', []],
    ['/assets/first.jpg', []],
    ['/assets/middle.jpg', ['Ice']],
  ]);
});
