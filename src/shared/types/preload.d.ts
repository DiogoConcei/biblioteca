export {};

import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  viewData,
  graphChapter,
  ReadingState,
} from '@shared/types/serie-model.interfaces';
import { ComicTieIn, TieIn } from 'electron/types/comic.interfaces';
import { DownloadTask, DownloadBatchResult } from 'electron/types/download.interfaces';
import {
  Literatures,
  APIResponse,
  LanStatus,
  MarkReadResult,
} from '../../electron/types/electron-auxiliar.interfaces';
import { MediaContent } from '../../electron/types/media.interfaces';
import {
  ChapterUploadPayload,
  ProcessedUploadResult,
  ProcessedChapterResult,
} from '../../features/upload/types/upload.interfaces';
import { Collection, SerieInCollection, ScrapedMetadata } from './collections.interfaces';
import { SerieHistoryEntry } from './history.interfaces';
import { SerieData, SerieEditForm, SerieForm } from './series.interfaces';
import {
  ComicCoverRegenerationResult,
  SystemResult,
  AppSettings,
} from './settings.interfaces';

export interface SuggestedCover {
  chapterName: string;
  path: string;
  url: string;
  page: number;
  recommended?: boolean;
}

interface LastReadResult {
  url: string;
  serie: Literatures | TieIn;
}

declare global {
  interface Window {
    electronAPI: {
      windowAction: {
        minimize: () => Promise<boolean>;
        toggleMaximize: () => Promise<boolean>;
        close: () => Promise<boolean>;
        onBeforeClose: (callback: () => void) => () => void;
        confirmReadyToClose: () => void;
      };

      system: {
        createBackup: (options?: {
          encrypt?: boolean;
          password?: string;
          description?: string;
          includeLargeFiles?: boolean;
        }) => Promise<APIResponse<undefined> & { path?: string }>;
        resetApplication: (options: {
          level: 'soft' | 'full';
          backupBefore?: boolean;
          preserve?: string[];
        }) => Promise<APIResponse<void>>;
        getBackupList: () => Promise<
          APIResponse<
            Array<{
              id: string;
              path: string;
              createdAt: string;
              description?: string;
              encrypted?: boolean;
            }>
          >
        >;
        restoreBackup: (backupPath: string) => Promise<APIResponse<void>>;
        removeBackup: (backupPath: string) => Promise<APIResponse<void>>;
        getSettings: () => Promise<APIResponse<AppSettings>>;
        setSettings: (settings: Partial<AppSettings>) => Promise<APIResponse<void>>;
        connectDrive: () => Promise<APIResponse<void>>;
        disconnectDrive: () => Promise<APIResponse<void>>;
        exportLogs: () => Promise<APIResponse<undefined> & { path?: string }>;
        clearLogs: () => Promise<APIResponse<void>>;
        createDebugBundle: () => Promise<APIResponse<undefined> & { path?: string }>;
        pickImage: () => Promise<APIResponse<string | null>>;
        regenerateComicCovers: () => Promise<SystemResult<ComicCoverRegenerationResult>>;
        getSeriesWithDownloads: () => Promise<APIResponse<viewData[]>>;
      };

      lan: {
        start: () => Promise<{ success: boolean } & LanStatus & { error?: string }>;
        stop: () => Promise<{ success: boolean } & LanStatus & { error?: string }>;
        getStatus: () => Promise<LanStatus>;
      };

      webUtilities: {
        getPathForFile: (file: File) => string;
        readFileAsDataUrl: (path: string) => string;
      };

      upload: {
        processFiles: (
          filePaths: string[],
        ) => Promise<APIResponse<ProcessedUploadResult>>;
        processSeries: (filePaths: string[]) => Promise<APIResponse<SerieData[]>>;
        uploadSerie: (serieData: SerieForm) => Promise<APIResponse<SerieForm>>;
        uploadSeries: (serieData: SerieForm[]) => Promise<APIResponse<SerieForm[]>>;
        listBooks: (sourcePath: string) => Promise<APIResponse<SerieForm[]>>;

        uploadChapter: (
          chapterData: ChapterUploadPayload,
        ) => Promise<APIResponse<ProcessedChapterResult>>;
        suggestCovers: (
          oldPath: string,
          type: LiteratureForm,
        ) => Promise<APIResponse<SuggestedCover[]>>;
        clearSuggestedCovers: () => Promise<APIResponse<void>>;
      };

      series: {
        getSeries: () => Promise<APIResponse<viewData[]>>;
        getSerie: (
          serieName: string,
          literatureForm: string,
        ) => Promise<APIResponse<Literatures | TieIn>>;
        createTieIn: (childSerie: ComicTieIn) => Promise<APIResponse<string | null>>;
        serieToCollection: (
          dataPath: string,
          collectionName: string,
        ) => Promise<APIResponse<void>>;
        favoriteSerie: (dataPath: string) => Promise<APIResponse<SerieInCollection>>;
        ratingSerie: (dataPath: string, userRating: number) => Promise<APIResponse<void>>;
        updateSerie: (data: SerieEditForm) => Promise<APIResponse<void>>;
        returnPage: (
          dataPath: string,
          serieName?: string,
        ) => Promise<APIResponse<string>>;
      };

      chapters: {
        getChapter: (
          serieName: string,
          chapter_id: number,
        ) => Promise<
          APIResponse<{ content: MediaContent; reading: ReadingState | null }>
        >;
        getBySerie: (serieId: number) => Promise<APIResponse<graphChapter[]>>;
        reorderChapters: (
          dataPath: string,
          newOrderIds: number[],
        ) => Promise<APIResponse<void>>;
        getNextChapter: (
          serieName: string,
          chapter_id: number,
        ) => Promise<APIResponse<{ url: string }>>;
        getPrevChapter: (
          serieName: string,
          chapter_id: number,
        ) => Promise<APIResponse<{ url: string }>>;
        markRead: (
          dataPath: string,
          chapter_id: number,
          isRead: boolean,
        ) => Promise<APIResponse<MarkReadResult>>;
        markReadBatch: (
          dataPath: string,
          chapterIds: number[],
          isRead: boolean,
        ) => Promise<APIResponse<MarkReadResult>>;

        saveLastRead: (
          serieId: number,
          chapter_id: number,
          reader: ReadingState,
        ) => Promise<APIResponse<void>>;
        acessLastRead: (serieId: number) => Promise<APIResponse<LastReadResult>>;
      };

      collections: {
        getCollections: () => Promise<APIResponse<Collection[]>>;
        updateCollectionCover: (
          collectionName: string,
          cover: string,
        ) => Promise<APIResponse<void>>;
      };

      history: {
        getRecents: (limit?: number) => Promise<APIResponse<SerieHistoryEntry[]>>;
        addToHistory: (dataPath: string, chapterId: number) => Promise<APIResponse<void>>;
      };

      download: {
        singleDownload: (
          dataPath: string,
          chapter_id: number,
        ) => Promise<APIResponse<void>>;
        singleRemove: (
          dataPath: string,
          chapter_id: number,
        ) => Promise<APIResponse<void>>;
        multipleDownload: (
          dataPath: string,
          chapterIds: number[],
        ) => Promise<APIResponse<DownloadBatchResult>>;
        readingDownload: (
          serieName: string,
          chapter_id: number,
        ) => Promise<APIResponse<void>>;
        checkDownload: (serieName: string, chapter_id: number) => Promise<boolean>;
        getTasks: () => Promise<DownloadTask[]>;
        addTask: (taskData: Partial<DownloadTask>) => Promise<DownloadTask>;
        pauseTask: (taskId: string) => Promise<boolean>;
        resumeTask: (taskId: string) => Promise<boolean>;
        cancelTask: (taskId: string) => Promise<boolean>;
        clearCompleted: () => Promise<boolean>;
      };

      image: {
        getCoverGallery: (coverGalleryPath: string) => Promise<APIResponse<string[]>>;
        addCoverToGallery: (
          coverGalleryPath: string,
          sourcePath: string,
        ) => Promise<APIResponse<string>>;
        getBackgroundGallery: (
          backgroundGalleryPath: string,
        ) => Promise<APIResponse<string[]>>;
        addToBackgroundGallery: (
          backgroundGalleryPath: string,
          sourcePath: string,
        ) => Promise<APIResponse<string>>;
        deleteCover: (coverPath: string) => Promise<APIResponse<void>>;
      };

      metadata: {
        fetchMetadata: (
          title: string,
          type: 'manga' | 'comic',
          year?: number,
          author?: string,
        ) => Promise<APIResponse<ScrapedMetadata[]>>;
      };
    };
  }
}
