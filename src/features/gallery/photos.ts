import type { ImageMetadata } from 'astro';

export interface Photo {
  imageUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}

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

/** Creates a thumbnail so panning the grid stays fast. */
export async function createPhoto(photo: ImageMetadata): Promise<Photo> {
  const { getImage } = await import('astro:assets');

  const thumbnail = await getImage({ src: photo, width: 640, height: 640, fit: 'contain' });

  return { imageUrl: photo.src, thumbnailUrl: thumbnail.src, width: photo.width, height: photo.height };
}
