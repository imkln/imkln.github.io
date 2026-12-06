import type { ImageMetadata } from 'astro';
import type { Collection } from '../types';
import entries from '../../../content/collections/index.json';
import page from '../../../content/collections/page.json';

interface CollectionSource {
  id: string;
  title: string;
  description: string;
  date: string;
  cover: string;
  titleStyle?: Record<string, string>;
}

export const collectionsPath = '/collections/';
export const collectionPage = page;

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

export function getCollections(
  records: readonly CollectionSource[] = entries,
  copy: Pick<
    typeof collectionPage,
    'title' | 'viewCollection'
  > = collectionPage,
  covers = import.meta.glob<ImageMetadata>(
    '/src/content/collections/covers/*.jpg',
    {
      eager: true,
      import: 'default',
    },
  ),
): Collection[] {
  const total = String(records.length).padStart(2, '0');
  const sorted = [...records].sort((first, second) =>
    second.date.localeCompare(first.date),
  );
  return sorted.map(
    ({ id, title, description, date, cover: filename, titleStyle }, index) => {
      const cover = covers[`/src/content/collections/covers/${filename}`];
      if (!cover) throw new Error(`Missing cover for "${id}": ${filename}`);

      return {
        id,
        title,
        description,
        cover,
        date,
        dateLabel: dateFormatter.format(new Date(date)),
        sequenceLabel: `${String(index + 1).padStart(2, '0')}/${total}`,
        titleStyle: titleStyle ?? {},
        linkLabel: `${copy.viewCollection}: ${title}`,
        pageTitle: `${title} | ${copy.title}`,
        destination: `${collectionsPath}${id}/`,
      };
    },
  );
}
