import type { SerieData } from '@/shared/types/series.interfaces';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  ReadingStatus,
  PrivacyStatus,
  AutoBackupStatus,
} from '@/shared/types/series.interfaces';
import type { UploadFormValues } from '../schemas/upload.schema';
import { ViewMode } from '@shared/types/serie-model.interfaces';

export type SerieFormValues = UploadFormValues['series'][number];

export const EMPTY_SERIE: SerieFormValues = {
  name: '',
  sanitizedName: '',
  genre: '',
  author: '',
  cover_path: '',
  language: '',
  privacy: PrivacyStatus.PUBLIC,
  autoBackup: AutoBackupStatus.NO,
  readingStatus: ReadingStatus.PENDING,
  viewMode: ViewMode.LIST,
  literatureForm: undefined as unknown as SerieFormValues['literatureForm'],
  tags: [],
  collections: [],
  archivesPath: '',
  backgroundImage: '',
  chaptersPath: '',
  oldPath: '',
  createdAt: '',
  description: '',
  deletedAt: '',
};

export function toSerieForm(data: SerieData): SerieFormValues {
  return { ...EMPTY_SERIE, ...data };
}
