import type { ImageMetadata } from 'astro';

export interface Collection {
  id: string;
  title: string;
  description: string;
  cover: ImageMetadata;
  date: string;
  dateLabel: string;
  sequenceLabel: string;
  titleStyle: Record<string, string>;
  linkLabel: string;
  pageTitle: string;
  destination: string;
}
