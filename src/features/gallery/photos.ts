import type { ImageMetadata } from 'astro';
import galleryCollections from '../../assets/gallery/collections.json';

export interface Photo {
  imageUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  collections: string[];
}

export interface GalleryImage {
  image: ImageMetadata;
  collections: string[];
}

/** Lists the gallery photos with the collections each one belongs to. */
export function getGalleryPhotos(
  images = import.meta.glob<ImageMetadata>('/src/assets/gallery/photos/*.{jpg,jpeg,JPG,JPEG}', {
    eager: true,
    import: 'default',
  }),
  collections: Record<string, string[]> = galleryCollections,
): GalleryImage[] {
  return Object.entries(images).map(([path, image]) => {
    const filename = path.split('/').pop() ?? '';
    const names = Object.keys(collections).filter((name) => collections[name]?.includes(filename));

    return { image, collections: names };
  });
}

/** Creates a thumbnail so panning the grid stays fast. */
export async function createPhoto({ image, collections }: GalleryImage): Promise<Photo> {
  const { getImage } = await import('astro:assets');

  const thumbnail = await getImage({ src: image, width: 640, height: 640, fit: 'contain' });
  const { src: imageUrl, width, height } = image;

  return { imageUrl, thumbnailUrl: thumbnail.src, width, height, collections };
}
