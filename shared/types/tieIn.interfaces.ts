import { LiteratureForm } from '@shared/types/literature.interfaces';
import { ViewMode } from '@shared/types/serie-model.interfaces';
import { ComicEdition } from './comic.interfaces';
import {
  ReadingStatus,
  PrivacyStatus,
  AutoBackupStatus,
} from '../../src/shared/types/series.interfaces';

export interface TieIn {
  id: number;
  name: string;
  sanitizedName: string;
  archivesPath: string;
  chaptersPath: string;
  dataPath: string;
  serieGallery: string;
  coverGallery: string;
  pagesGallery: string;
  backgroundGallery: string;
  coverImage: string;
  totalChapters: number;
  chaptersRead: number;
  literatureForm: LiteratureForm;
  chapters: ComicEdition[];
  readingData: {
    lastChapterId: number; // último lido por completo (como hoje)
    lastReadAt: string;
    lastOpenedChapterId: number; // novo; 0 = nunca aberto
    lastOpenedAt: string; // novo; '' = nunca aberto
  };
  genre: string;
  author: string;
  language: string;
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
    isCreated: boolean;
    viewMode: ViewMode;
  };
  backgroundImage: string;
  description: string;
  createdAt: string;
  deletedAt: string;
  tags: string[];
  comments: string[];
}

export interface ComicTieIn {
  serieName: string;
  archivesPath: string;
  dataPath: string;
  compiledComic: boolean;
  coverImage: string;
  id: number;
  parentId?: number;
}
