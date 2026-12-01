import { SerieInCollection } from '@/shared/types/collections.interfaces';

export const sortedFavorites = (series: SerieInCollection[]): SerieInCollection[] =>
  [...series].sort((a, b) => b.rating - a.rating);

export function splitShelf(items: SerieInCollection[], max: number) {
  const visible = items.length > max ? items.slice(0, max - 1) : items;
  return { visible, hiddenCount: items.length - visible.length };
}

export const topTags = (tags: string[], limit: number) =>
  [...tags].sort((a, b) => a.localeCompare(b)).slice(0, limit);

export const progressPercent = (read: number, total: number) =>
  total > 0 ? Math.min(100, Math.round((read / total) * 100)) : 0;
