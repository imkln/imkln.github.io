import type { ImageMetadata } from 'astro';

export function getGalleryPhotos(
  images = import.meta.glob<ImageMetadata>(
    '/src/assets/gallery/*.{jpg,jpeg,JPG,JPEG}',
    {
      eager: true,
      import: 'default',
    },
  ),
) {
  return Object.entries(images)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([, image]) => image);
}
