import type { ImageMetadata } from 'astro';

export function getGalleryPhotos(
  images = import.meta.glob<ImageMetadata>('/src/assets/gallery/*.jpg', {
    eager: true,
    import: 'default',
  }),
) {
  return Object.entries(images)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([, image]) => image);
}
