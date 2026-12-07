import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  graphChapter,
  graphSerie,
  ReadingState,
  ViewMode,
} from '@shared/types/serie-model.interfaces';
import { ReadingStatus, AutoBackupStatus } from '@/shared/types/series.interfaces';
import { PrivacyStatus } from '@/shared/types/series.interfaces';

export interface Book extends graphSerie<BookChapter> {
  id: number;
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
  backgroundImage: string;
  pagesGallery: string;
  chapters: BookChapter[];
  totalChapters: number;
  chaptersRead: number;
  literatureForm: LiteratureForm.BOOK;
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
  comments: string[];
  tags: string[];
  description: string;
  deletedAt: string;
  createdAt: string;
}

export interface BookChapter extends graphChapter {
  id: number;
  order: number;
  chapterNumber: {
    label: string;
    value: number;
  };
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
