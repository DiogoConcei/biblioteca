import { LiteratureForm } from '@shared/types/literature.interfaces';
import { Literatures } from '../../electron/types/electron-auxiliar.interfaces';
import { Collection } from '@/shared/types/collections.interfaces';
import { TieIn } from './tieIn.interfaces';

export interface HistoryFile {
  summaries: SerieHistoryEntry[];
  events: ReadEvent[];
}

export interface SerieHistoryEntry {
  serieId: number;
  serieName: string;
  coverImage: string;
  literatureForm: LiteratureForm;
  lastChapterId: number;
  lastChapterLabel: string;
  lastReadAt: string;
  chaptersRead: number;
  totalChapters: number;
  lastOpenedChapterId: number;
  lastOpenedAt: string;
}

export interface ReadEvent {
  serieId: number;
  chapterName: string;
  literatureForm: LiteratureForm;
  isRead: boolean;
  chapterId: number;
  readAt: string;
}

export interface MarkReadResult {
  recents: Collection;
  history: SerieHistoryEntry[];
}

export interface LastReadResult {
  url: string;
  serie: Literatures | TieIn;
}
