import { Manga, MangaChapter } from './manga.interfaces';
import { Book, BookChapter } from './book.interfaces';
import { MediaContent } from './media.interfaces';
import { Comic, ComicEdition } from './comic.interfaces';
import { TieIn } from './tieIn.interfaces';
import {
  ReadingStatus,
  AutoBackupStatus,
  PrivacyStatus,
} from '../../src/shared/types/series.interfaces';

export const CHAPTER_BUSY = 'CHAPTER_BUSY';

export type LiteratureChapter = ComicEdition | MangaChapter | BookChapter;
export type PathKind = 'serie' | 'chapter' | 'tie-in' | 'invalid';

export interface DownloadBatchResult {
  done: number[];
  failed: number[];
  busy: number[];
}

export enum LiteratureForm {
  MANGA = 'Manga',
  COMIC = 'Quadrinho',
  BOOK = 'Books',
}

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

export type Literatures = Manga | Comic | Book;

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

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ChapterResponse<T> extends APIResponse<T> {
  lastCfi?: string;
  lastPageRead?: number;
}

export type GetChapterResponse = ChapterResponse<MediaContent>;

export type LiteratureForms = 'Manga' | 'Quadrinho' | 'Book';

export type LiteratureChapterAttributes = string | number | boolean;

export interface ChapterView {
  id: number;
  serieName: string;
  chapterName: string;
  isLoading: boolean;
  type: 'comic' | 'book' | 'pdf';
  originalPath?: string;
  isDownloaded: DownloadStatus;
  pages: string[];
  quantityPages: number;
  currentPage: number;
  lastPageRead?: number;
  lastCfi?: string;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface AppConfig {
  settings: {
    reading_mode: 'single_page' | 'double_page' | 'vertical_scroll';
    zoom: 'fit_width' | 'fit_height' | 'original_size';
    ligth_mode: boolean;
    full_screen: boolean;
  };
  metadata: {
    global_id: number;
  };
}

export type ReadableSerie = Literatures | TieIn;

export type Status = ReadingStatus;

export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface LocalSettings {
  backupAuto: boolean;
  backupSchedule: {
    frequency: BackupFrequency;
    time: string;
  };
  backupRetention: number;
  uploadBackupsToDrive: boolean;
  themeMode: ThemeMode;
  accentColor: string;
  compactMode: boolean;
  sendLogsWithBugReport: boolean;
  driveConnected: boolean;
}

export interface BackupMeta {
  id: string;
  path: string;
  createdAt: string;
  description?: string;
  encrypted?: boolean;
}

export interface ComicCoverRegenerationProgress {
  total: number;
  processed: number;
  currentComic?: string;
  regenerated: number;
  skipped: number;
  failed: number;
}

export interface ComicCoverRegenerationResult {
  total: number;
  processed: number;
  regenerated: number;
  skipped: number;
  failed: number;
  failures: Array<{ comic: string; reason: string }>;
}

export interface LastReadCandidate {
  serie: ReadableSerie;
  chapterId: number;
  lastPageRead: number;
  isRead: boolean;
  timestamp: number;
}

export enum ViewMode {
  LIST = 'List',
  GALLERY = 'Gallery',
  SPOTLIGHT = 'Spotlight',
}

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
    lastChapterId: number;
    lastReadAt: string;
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
  page: {
    lastPageRead: number;
    favoritePage: number;
    lastCfi?: string;
  };
}

export interface LanStatus {
  active: boolean;
  url: string;
  hostname?: string;
  token: string;
  qrCode?: string;
}

export interface SuggestedCover {
  chapterName: string;
  path: string;
  url: string;
  page: number;
  recommended?: boolean;
}
