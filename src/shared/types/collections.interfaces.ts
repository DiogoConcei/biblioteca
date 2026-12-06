import { LiteratureForm } from '@shared/types/literature.interfaces';
import { ReadingStatus } from '../../shared/types/series.interfaces';
import { LiteratureForms } from '../../../electron/types/electron-auxiliar.interfaces';

export interface CreateCollectionDTO extends Omit<Collection, 'createdAt' | 'updatedAt'> {
  seriesCoverId?: number | null;
}

export interface AddToCollectionInput {
  id: number;
  name: string;
  coverImage: string;
  dataPath: string;
  totalChapters: number;
}

export interface ScrapedMetadata {
  title: string;
  altTitles?: string[];
  description: string;
  authors?: string[];
  artists?: string[];
  genres?: string[];
  publishedAt?: string;
  status?: ReadingStatus;
  coverUrl?: string;
  source: string;
  scrapedAt: string;
}

export interface Collection {
  id?: string;
  name: string;
  description: string;
  coverImage: string;
  series: SerieInCollection[];
  includeInAutoBackup?: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface SerieInCollection {
  id: number;
  name: string;
  description: string;
  coverImage: string;
  archivesPath: string;
  totalChapters: number;
  status: ReadingStatus;
  backgroundImage?: string | null;
  recommendedBy: string;
  originalOwner: string;
  rating: number;
  addAt: string;
  position: number;
  literatureForm: LiteratureForm;
}

export interface MetadataPayload {
  description: string;
  source: 'xml' | 'scrapper';
}
