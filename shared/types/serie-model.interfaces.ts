import { LiteratureForm } from '@shared/types/literature.interfaces';
import { Book, BookChapter } from '@shared/types/book.interfaces';
import { Comic, ComicEdition } from '@shared/types/comic.interfaces';
import { Manga, MangaChapter } from '@shared/types/manga.interfaces';
import { TieIn } from '@shared/types/tieIn.interfaces';
import {
  ReadingStatus,
  AutoBackupStatus,
  PrivacyStatus,
} from '../../src/shared/types/series.interfaces';

export interface graphSerie<C extends graphChapter = graphChapter> {
  id: number;
  name: string;
  sanitizedName: string;
  description: string;
  genre?: string;
  author?: string;
  language?: string;
  coverImage: string;
  archivesPath: string;
  chaptersPath: string;
  dataPath: string;
  serieGallery: string;
  coverGallery: string;
  backgroundGallery: string;
  pagesGallery: string;
  chapters: C[];
  totalChapters: number;
  chaptersRead: number;
  literatureForm: LiteratureForm;
  readingData: {
    lastChapterId: number; // último lido por completo (como hoje)
    lastReadAt: string;
    lastOpenedChapterId: number; // novo; 0 = nunca aberto
    lastOpenedAt: string; // novo; '' = nunca aberto
  };
  metadata: {
    status: ReadingStatus;
    collections: string[];
    recommendedBy?: string;
    originalOwner?: string;
    lastDownload: number;
    privacy: PrivacyStatus;
    rating?: number;
    isFavorite: boolean;
    autoBackup: AutoBackupStatus;
    compiledComic?: boolean;
    viewMode: ViewMode;
  };
  comments: string[];
  tags: string[];
  backgroundImage: string;
  deletedAt: string;
  createdAt: string;
}

export interface graphChapter {
  id: number; // unico
  order: number; // posição
  chapterNumber: {
    // exibição
    label: string;
    value: number;
  };
  serieName: string;
  name: string;
  sanitizedName: string;
  coverImage?: string;
  archivesPath: string;
  chapterPath: string;
  createdAt: string;
  isRead: boolean;
  isDownloaded: 'not_downloaded' | 'downloading' | 'downloaded';
  reading: ReadingState | null;
  page: { favoritePage: number };
}

export type Locator = {
  percent: number; // 0 a 1, sempre presente
} & (
  | { kind: 'page'; page: number; totalPages: number } // mangá, quadrinho e PDF
  | { kind: 'cfi'; cfi: string } // EPUB
);

export type ReadingState = { anchor: Locator; stack: Locator[] };

export type LiteraturesAttributes =
  | string
  | number
  | boolean
  | LiteratureForm
  | ReadingStatus
  | 'Publica'
  | 'Privada'
  | 'Sim'
  | 'Não';

export type DownloadStatus = 'not_downloaded' | 'downloading' | 'downloaded';

export interface NormalizedSerieData {
  id: number;
  name: string;
  coverImage: string;
  archivesPath: string;
  chaptersPath: string;
  totalChapters: number;
  status: ReadingStatus;
  isFavorite: boolean;
  collections: string[];
  recommendedBy?: string;
  originalOwner?: string;
  rating?: number;
}

export interface viewData {
  id: number;
  name: string;
  description?: string;
  coverImage: string;
  chaptersRead: number;
  dataPath: string;
  totalChapters: number;
  literatureForm: LiteratureForm;
}

export type LiteratureChapterAttributes = string | number | boolean;

export enum ViewMode {
  LIST = 'List',
  GALLERY = 'Gallery',
  SPOTLIGHT = 'Spotlight',
}

export type LiteratureChapter = ComicEdition | MangaChapter | BookChapter;

export type Literatures = Manga | Comic | Book;

export type ReadableSerie = Literatures | TieIn;
