import { LiteratureForm } from '@shared/types/literature.interfaces';

import { Manga } from '@shared/types/manga.interfaces';
import { Comic } from '@shared/types/comic.interfaces';

import { ViewMode } from '@shared/types/serie-model.interfaces';
import { LiteratureChapter } from '../../../electron/types/electron-auxiliar.interfaces';

export enum ReadingStatus {
  IN_PROGRESS = 'Em andamento',
  COMPLETED = 'Completo',
  PENDING = 'Pendente',
}

export enum AutoBackupStatus {
  YES = 'Sim',
  NO = 'Não',
}

export enum PrivacyStatus {
  PUBLIC = 'Pública',
  PRIVATE = 'Privada',
}

export interface SerieData {
  name: string;
  sanitizedName: string;
  newPath: string;
  oldPath: string;
  createdAt: string;
}

export interface SerieForm {
  name: string;
  genre?: string;
  author?: string;
  language?: string;
  cover_path: string;
  literatureForm: LiteratureForm;
  collections: string[];
  tags: string[];
  privacy: PrivacyStatus;
  autoBackup: AutoBackupStatus;
  readingStatus: ReadingStatus;
  sanitizedName: string;
  chaptersPath: string;
  description?: string;
  backgroundImage?: string;
  viewMode: ViewMode;
  oldPath: string;
  archivesPath: string;
  chapterOrder?: string[];
  createdAt: string;
  deletedAt: string;
}

export interface SerieEditForm {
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
  chapters: LiteratureChapter[];
  totalChapters: number;
  chaptersRead: number;
  serieGallery: string;
  backgroundGallery: string;
  coverGallery: string;
  pagesGallery: string;
  literatureForm: LiteratureForm;
  description: string;
  readingData: {
    lastChapterId: number; // último lido por completo (como hoje)
    lastReadAt: string;
    lastOpenedChapterId: number; // novo; 0 = nunca aberto
    lastOpenedAt: string; // novo; '' = nunca aberto
  };
  backgroundImage: string;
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

export interface SeriesTypes {
  serie: Comic | Manga;
}
