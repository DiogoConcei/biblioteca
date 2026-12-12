import { ipcRenderer, contextBridge, webUtils } from 'electron';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { ReadingState } from '@shared/types/serie-model.interfaces';
import { viewData } from '@shared/types/serie-model.interfaces';
import {
  Collection,
  SerieInCollection,
  ScrapedMetadata,
} from '../src/shared/types/collections.interfaces.ts';
import {
  SerieData,
  SerieEditForm,
  SerieForm,
} from '../src/shared/types/series.interfaces.ts';
import {
  APIResponse,
  Literatures,
  SuggestedCover,
} from './types/electron-auxiliar.interfaces.ts';
import { TieIn, ComicTieIn } from '@shared/types/tieIn.interfaces.ts';
import {
  LastReadResult,
  MarkReadResult,
  SerieHistoryEntry,
} from '@shared/types/history.interfaces.ts';
import { MediaContent } from './types/media.interfaces.ts';
import {
  ProcessedUploadResult,
  ChapterUploadPayload,
  ProcessedChapterResult,
} from './types/upload.interfaces.ts';

contextBridge.exposeInMainWorld('electronAPI', {
  windowAction: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    onBeforeClose: (callback: () => void): (() => void) => {
      const listener = () => callback();
      ipcRenderer.on('window:before-close', listener);
      return () => ipcRenderer.removeListener('window:before-close', listener);
    },
    confirmReadyToClose: (): void => {
      ipcRenderer.send('window:ready-to-close');
    },
  },

  system: {
    createBackup: (options?: {
      encrypt?: boolean;
      password?: string;
      description?: string;
      includeLargeFiles?: boolean;
    }) => ipcRenderer.invoke('system:create-backup', options),
    resetApplication: (options: {
      level: 'soft' | 'full';
      backupBefore?: boolean;
      preserve?: string[];
    }) => ipcRenderer.invoke('system:reset-application', options),
    getBackupList: () => ipcRenderer.invoke('system:get-backup-list'),
    restoreBackup: (backupPath: string) =>
      ipcRenderer.invoke('system:restore-backup', backupPath),
    removeBackup: (backupPath: string) =>
      ipcRenderer.invoke('system:remove-backup', backupPath),
    getSettings: () => ipcRenderer.invoke('system:get-settings'),
    setSettings: (settings: Record<string, unknown>) =>
      ipcRenderer.invoke('system:set-settings', settings),
    connectDrive: () => ipcRenderer.invoke('system:connect-drive'),
    disconnectDrive: () => ipcRenderer.invoke('system:disconnect-drive'),
    exportLogs: () => ipcRenderer.invoke('system:export-logs'),
    clearLogs: () => ipcRenderer.invoke('system:clear-logs'),
    createDebugBundle: () => ipcRenderer.invoke('system:create-debug-bundle'),
    regenerateComicCovers: () => ipcRenderer.invoke('system:regenerate-comic-covers'),
    pickImage: () => ipcRenderer.invoke('system:pick-image'),
    getSeriesWithDownloads: () => ipcRenderer.invoke('system:get-series-with-downloads'),
  },

  lan: {
    start: () => ipcRenderer.invoke('lan:start'),
    stop: () => ipcRenderer.invoke('lan:stop'),
    getStatus: () => ipcRenderer.invoke('lan:status'),
  },

  webUtilities: {
    getPathForFile: (file: File): string => webUtils.getPathForFile(file),
    readFileAsDataUrl: (path: string): Promise<string> =>
      ipcRenderer.invoke('web:readFileAsDataUrl', path),
  },

  upload: {
    processFiles: (filePaths: string[]): Promise<APIResponse<ProcessedUploadResult>> =>
      ipcRenderer.invoke('upload:process-files', filePaths),
    processSeries: (filePaths: string[]): Promise<APIResponse<SerieData[]>> =>
      ipcRenderer.invoke('upload:process-series', filePaths),
    uploadSerie: (serieData: SerieForm): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:process-serie', serieData),
    uploadSeries: (serieData: SerieForm[]): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:process-series', serieData),
    uploadChapter: (
      chapterData: ChapterUploadPayload,
    ): Promise<APIResponse<ProcessedChapterResult>> =>
      ipcRenderer.invoke('chapter:upload-chapter', chapterData),
    listBooks: (sourcePath: string) =>
      ipcRenderer.invoke('upload:list-books', sourcePath),
    suggestCovers: (
      oldPath: string,
      type: LiteratureForm,
    ): Promise<APIResponse<SuggestedCover[]>> =>
      ipcRenderer.invoke('upload:suggest-cover', oldPath, type),
    clearSuggestedCovers: (): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:clear-temp-covers'),
  },

  series: {
    getSeries: (): Promise<APIResponse<viewData[]>> =>
      ipcRenderer.invoke('serie:get-all'),
    getSerie: (
      serieName: string,
      literatureForm: string,
    ): Promise<APIResponse<Literatures | TieIn>> =>
      ipcRenderer.invoke('serie:get', serieName, literatureForm),
    createTieIn: (childSerie: ComicTieIn): Promise<APIResponse<string | null>> =>
      ipcRenderer.invoke('serie:create-TieIn', childSerie),
    serieToCollection: (
      dataPath: string,
      collectionName: string,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('serie:add-to-collection', dataPath, collectionName),
    ratingSerie: (dataPath: string, userRating: number): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('serie:rating', dataPath, userRating),
    favoriteSerie: (dataPath: string): Promise<APIResponse<SerieInCollection>> =>
      ipcRenderer.invoke('serie:favorite', dataPath),
    updateSerie: (data: SerieEditForm): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('serie:update-serie', data),
    returnPage: (dataPath: string, serieName?: string): Promise<APIResponse<string>> =>
      ipcRenderer.invoke('chapter:return-page', dataPath, serieName),
  },

  chapters: {
    getChapter: (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ content: MediaContent; reading: ReadingState | null }>> =>
      ipcRenderer.invoke('chapter:get-single', serieName, chapter_id),
    saveLastRead: (
      serieId: number,
      chapter_id: number,
      reader: ReadingState,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('reading:save', serieId, chapter_id, reader),
    acessLastRead: (serieId: number): Promise<APIResponse<LastReadResult>> =>
      ipcRenderer.invoke('chapter:acess-last-read', serieId),
    getNextChapter: (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> =>
      ipcRenderer.invoke('chapter:get-next-chapter', serieName, chapter_id),
    getPrevChapter: (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> =>
      ipcRenderer.invoke('chapter:get-prev-chapter', serieName, chapter_id),
    reorderChapters: (
      dataPath: string,
      newOrderIds: number[],
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('chapter:reorder', dataPath, newOrderIds),
    getBySerie: (serieId: number) => ipcRenderer.invoke('chapter:get-by-serie', serieId),
    markRead: (
      dataPath: string,
      chapter_id: number,
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> =>
      ipcRenderer.invoke('chapter:mark-read', dataPath, chapter_id, isRead),
    markReadBatch: (
      dataPath: string,
      chapterIds: number[],
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> =>
      ipcRenderer.invoke('chapter:mark-read-batch', dataPath, chapterIds, isRead),
  },

  collections: {
    getCollections: (): Promise<APIResponse<Collection[]>> =>
      ipcRenderer.invoke('collection:get-all'),
    updateCollectionCover: (
      collectionName: string,
      cover: string,
    ): Promise<APIResponse<Collection[]>> =>
      ipcRenderer.invoke('collection:update-collection-cover', collectionName, cover),
  },

  download: {
    singleDownload: (dataPath: string, chapter_id: number): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:single', dataPath, chapter_id),
    singleRemove: (dataPath: string, chapter_id: number): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:delete', dataPath, chapter_id),
    multipleDownload: (dataPath: string, chapterIds: number[]) =>
      ipcRenderer.invoke('donwload:multiple', dataPath, chapterIds),
    readingDownload: (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:reading', serieName, chapter_id),
    checkDownload: (serieName: string, chapter_id: number): Promise<boolean> =>
      ipcRenderer.invoke('download:check', serieName, chapter_id),
    getTasks: () => ipcRenderer.invoke('download:get-tasks'),
    addTask: (taskData: string) => ipcRenderer.invoke('download:add-task', taskData),
    pauseTask: (taskId: string) => ipcRenderer.invoke('download:pause-task', taskId),
    resumeTask: (taskId: string) => ipcRenderer.invoke('download:resume-task', taskId),
    cancelTask: (taskId: string) => ipcRenderer.invoke('download:cancel-task', taskId),
  },

  history: {
    getRecents: (limit?: number): Promise<APIResponse<SerieHistoryEntry[]>> =>
      ipcRenderer.invoke('history:get-recents', limit),
    addToHistory: (dataPath: string, chapterId: number): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('history:add-to-history', dataPath, chapterId),
    updateHistory: (serieId: number, chapterId: number): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('history:update-history', serieId, chapterId),
  },

  image: {
    getCoverGallery: (coverGalleryPath: string): Promise<APIResponse<string[]>> =>
      ipcRenderer.invoke('image:get-cover-gallery', coverGalleryPath),
    addCoverToGallery: (
      coverGalleryPath: string,
      sourcePath: string,
    ): Promise<APIResponse<string>> =>
      ipcRenderer.invoke('image:add-cover', coverGalleryPath, sourcePath),
    getBackgroundGallery: (
      backgroundGalleryPath: string,
    ): Promise<APIResponse<string[]>> =>
      ipcRenderer.invoke('image:get-background-gallery', backgroundGalleryPath),
    addToBackgroundGallery: (
      backgroundGalleryPath: string,
      sourcePath: string,
    ): Promise<APIResponse<string>> =>
      ipcRenderer.invoke('image:add-background', backgroundGalleryPath, sourcePath),
    deleteCover: (coverPath: string): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('image:delete-cover', coverPath),
  },

  metadata: {
    fetchMetadata: (
      title: string,
      type: 'manga' | 'comic',
      year?: number,
      author?: string,
    ): Promise<APIResponse<ScrapedMetadata[]>> =>
      ipcRenderer.invoke('metadata:fetch', title, type, year, author),
  },
});
