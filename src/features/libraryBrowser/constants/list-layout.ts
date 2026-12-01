export const progressPercent = (read: number, total: number) =>
  total > 0 ? Math.min(100, Math.round((read / total) * 100)) : 0;

export const MAX_SHELF = 6;
export const MAX_TAGS = 3;
