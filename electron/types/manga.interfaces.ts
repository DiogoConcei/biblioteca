import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  graphChapter,
  graphSerie,
  ReadingState,
  ViewMode,
} from '@shared/types/serie-model.interfaces';
import {
  ReadingStatus,
  AutoBackupStatus,
  PrivacyStatus,
} from '../../src/shared/types/series.interfaces';

export interface Manga extends graphSerie<MangaChapter> {
  name: string;
  sanitizedName: string;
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
  chapters: MangaChapter[];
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
    viewMode: ViewMode;
  };
  backgroundImage: string;
  comments: string[];
  tags: string[];
  deletedAt: string;
  createdAt: string;
}

export interface MangaChapter extends graphChapter {
  id: number;
  serieName: string;
  name: string;
  sanitizedName: string;
  archivesPath: string;
  chapterPath: string;
  createdAt: string;
  isRead: boolean;
  isDownloaded: 'not_downloaded' | 'downloading' | 'downloaded';
  reading: ReadingState | null;
  page: { favoritePage: number }; // lastPageRead e lastCfi saem
}

export interface MangaConfig {
  config: {
    settings: {
      readingMode: 'single_page' | 'double_page' | 'vertical_scroll';
      zoom: 'fit_width' | 'fit_height' | 'original_size';
      lightMode: boolean;
      fullScreen: boolean;
    };
  };
}
