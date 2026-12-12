import { Chapter } from '../types/chapter.interfaces';
import { MAX_NEW_BADGES } from '../constants/chapterConstants';
import { DAY_MS, NEW_CHAPTER_DAYS } from '../constants/chapterConstants';
import { ReadingState } from '@shared/types/serie-model.interfaces';
import { CompiledBookItem, VisitedMarker } from '../types/spotligth-interfaces';
import { BookChapter } from '../../../../electron/types/book.interfaces';

export const daysSince = (chapter: Chapter) =>
  Math.floor((Date.now() - new Date(chapter.createdAt).getTime()) / DAY_MS);

export const isRecent = (chapter: Chapter) => daysSince(chapter) < NEW_CHAPTER_DAYS;

export const addedLabel = (days: number) => {
  if (days <= 0) return 'Adicionado hoje';
  if (days === 1) return 'Adicionado há 1 dia';
  return `Adicionado há ${days} dias`;
};

export const subtitleOf = (chapter: Chapter, isNew: boolean): string => {
  if (chapter.isDownloaded === 'downloading') return 'Baixando…';
  if (chapter.isRead) return 'Lido';
  // const lastPage = chapter.page?.lastPageRead ?? 0;
  // if (lastPage > 0) return `Parou na pág. ${lastPage}`;
  if (isNew) return addedLabel(daysSince(chapter));
  if (chapter.isDownloaded === 'downloaded') return 'Baixado';
  return '';
};

export const formatChapterNumber = (chapter: Chapter): string => {
  const raw = chapter.chapterNumber?.label ?? String(chapter.order);
  return /^\d+$/.test(raw) ? raw.padStart(2, '0') : raw;
};

export function readPercent(read: number, total: number): number {
  return total > 0 ? Math.round((read / total) * 100) : 0;
}

export function getNewChapterIds(chapters: Chapter[]): Set<number> {
  const recent = chapters.filter(isRecent);
  return recent.length <= MAX_NEW_BADGES
    ? new Set(recent.map((c) => c.id))
    : new Set<number>();
}

export function getContinueChapter<T extends { id: number }>(
  readingData: { lastOpenedChapterId: number; lastChapterId: number },
  chapters: T[],
): T | undefined {
  const id = readingData.lastOpenedChapterId || readingData.lastChapterId;
  return chapters.find((c) => c.id === id) ?? chapters[0];
}
export function getContinueLabel(chapter?: { reading: ReadingState | null }): string {
  const anchor = chapter?.reading?.anchor;

  if (!anchor) return 'Começar a ler';

  return anchor.kind === 'page'
    ? `Continuar leitura · p.${anchor.page + 1}`
    : `Continuar leitura · ${Math.round(anchor.percent * 100)}%`;
}

export function getReadingProgress(chapter?: {
  isRead: boolean;
  reading: ReadingState | null;
}): { percent: number; stats: string } {
  const anchor = chapter?.reading?.anchor;

  if (!anchor) {
    return chapter?.isRead
      ? { percent: 100, stats: 'Lido' }
      : { percent: 0, stats: 'Não iniciado' };
  }

  const percent = Math.round((anchor.percent ?? 0) * 100);
  const position =
    anchor.kind === 'page' && anchor.totalPages
      ? `Pág. ${anchor.page + 1} de ${anchor.totalPages} · ${percent}%`
      : `${percent}%`;

  return { percent, stats: chapter?.isRead ? `Lido · relendo em ${percent}%` : position };
}

export function getVisitedMarkers(chapter?: {
  reading: ReadingState | null;
}): VisitedMarker[] {
  const reading = chapter?.reading;
  if (!reading) return [];

  const anchorPercent = Math.round((reading.anchor.percent ?? 0) * 100);

  return reading.stack
    .map((l) => {
      const percent = Math.round((l.percent ?? 0) * 100);
      return {
        percent,
        label: l.kind === 'page' ? `p.${l.page + 1}` : `${percent}%`,
      };
    })
    .filter((m) => m.percent !== anchorPercent); // o thumb já mostra a anchor
}

export function buildCompiledBooks(
  chapters: BookChapter[],
  currentId?: number,
): CompiledBookItem[] {
  return [...chapters]
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      id: c.id,
      name: c.name,
      coverImage: c.coverImage,
      progress: getReadingProgress(c).percent,
      status: c.isRead ? 'Lido' : c.reading ? 'Lendo' : 'Não iniciado',
      isCurrent: c.id === currentId,
    }));
}

export const getFileExtension = (fileName: string) => {
  const ext = fileName.split('.').pop();
  return ext && ext !== fileName ? ext.toUpperCase() : 'EPUB';
};
