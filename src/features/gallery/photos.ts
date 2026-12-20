import type { ImageMetadata } from 'astro';

/** Lists the gallery photos in filename order. */
export function getGalleryPhotos(
  images = import.meta.glob<ImageMetadata>('/src/assets/gallery/*.{jpg,jpeg,JPG,JPEG}', {
    eager: true,
    import: 'default',
  }),
) {
  return Object.entries(images)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([, image]) => image);
}

/** Creates a grid thumbnail and uses the full-size image for the preview. */
export async function preparePhoto(photo: ImageMetadata) {
  const { getImage } = await import('astro:assets');

  const thumbnail = await getImage({
    src: photo,
    width: 640,
    height: 640,
    fit: 'contain',
    format: 'webp',
    quality: 80,
  });

  return {
    src: thumbnail.src,
    zoom: photo.src,
    width: photo.width,
    height: photo.height,
  };
}
