import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  graphChapter,
  graphSerie,
  ReadingState,
  ViewMode,
} from '@shared/types/serie-model.interfaces';
import { ReadingStatus, AutoBackupStatus } from '@/shared/types/series.interfaces';
import { ComicTieIn } from './tieIn.interfaces';
import { PrivacyStatus } from '@/shared/types/series.interfaces';

export interface Comic extends graphSerie<ComicEdition> {
  id: number;
  name: string;
  sanitizedName: string;
  archivesPath: string;
  chaptersPath: string;
  dataPath: string;
  serieGallery: string;
  backgroundGallery: string;
  coverGallery: string;
  pagesGallery: string;
  backgroundImage: string;
  coverImage: string;
  totalChapters: number;
  chaptersRead: number;
  genre?: string;
  author?: string;
  language?: string;
  literatureForm: LiteratureForm;
  readingData: {
    lastChapterId: number; // último lido por completo (como hoje)
    lastReadAt: string;
    lastOpenedChapterId: number; // novo; 0 = nunca aberto
    lastOpenedAt: string; // novo; '' = nunca aberto
  };
  chapters: ComicEdition[];
  childSeries?: ComicTieIn[];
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
    compiledComic: boolean;
    viewMode: ViewMode;
  };
  createdAt: string;
  deletedAt: string;
  tags: string[];
  comments: string[];
}

export interface ComicEdition extends graphChapter {
  id: number;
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
  page: { favoritePage: number }; // lastPageRead e lastCfi saem
}

export interface ComicConfig {
  config: {
    settings: {
      readingMode: 'single_page' | 'double_page' | 'vertical_scroll';
      zoom: 'fit_width' | 'fit_height' | 'original_size';
      lightMode: boolean;
      fullScreen: boolean;
    };
  };
}

export enum ComicCategory {
  NORMAL = 0,
  SPECIAL = 1,
  EXTRA = 2,
}
