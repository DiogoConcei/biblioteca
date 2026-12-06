import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  graphChapter,
  graphSerie,
  ViewMode,
} from '@shared/types/serie-model.interfaces';
import {
  ReadingStatus,
  AutoBackupStatus,
} from '@/shared/types/series.interfaces';
import { PrivacyStatus } from '@/shared/types/series.interfaces';

export interface Book extends graphSerie<BookChapter> {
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
    viewMode: ViewMode;
  };
  comments: string[];
  tags: string[];
  deletedAt: string;
  createdAt: string;
}

export interface BookChapter extends graphChapter {
  id: number;
  serieName: string;
  name: string;
  sanitizedName: string;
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
