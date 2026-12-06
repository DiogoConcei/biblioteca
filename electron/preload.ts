import { ipcRenderer, contextBridge, webUtils } from 'electron';
import { MarkReadResult } from './types/history.interfaces.ts';
import { graphSerie, viewData } from '@shared/types/serie-model.interfaces';
import {
  APIResponse,
  LiteratureChapter,
  Literatures,
  ChapterResponse,
  GetChapterResponse,
} from './types/electron-auxiliar.interfaces.ts';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import {
  SerieData,
  SerieEditForm,
  SerieForm,
} from '../src/shared/types/series.interfaces.ts';
import {
  ProcessedUploadResult,
  ChapterUploadPayload,
  ProcessedChapterResult,
} from './types/upload.interfaces.ts';
import {
  CreateCollectionDTO,
  Collection,
  SerieInCollection,
  ScrapedMetadata,
} from '../src/shared/types/collections.interfaces.ts';
import { LastReadResult } from './types/history.interfaces.ts';
import { ComicTieIn, TieIn } from './types/tieIn.interfaces.ts';
import { SerieHistoryEntry } from './types/history.interfaces.ts';
import { SuggestedCover } from './types/electron-auxiliar.interfaces.ts';
import { MediaContent } from './types/media.interfaces.ts';

// --------- Expose some API to the Renderer process ---------
contextBridge.exposeInMainWorld('electronAPI', {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args));
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args;
    return ipcRenderer.off(channel, ...omit);
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args;
    return ipcRenderer.send(channel, ...omit);
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args;
    return ipcRenderer.invoke(channel, ...omit);
  },

  emit: (channel: string, ...args: unknown[]) => ipcRenderer.send(channel, ...args),

  windowAction: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:toggle-maximize'),
    close: () => ipcRenderer.invoke('window:close'),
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
    readFileAsDataUrl: (path: string) =>
      ipcRenderer.invoke('web:readFileAsDataUrl', path),
  },

  upload: {
    processFiles: (filePaths: string[]): Promise<APIResponse<ProcessedUploadResult>> =>
      ipcRenderer.invoke('upload:process-files', filePaths),
    uploadSerie: (serieData: SerieForm): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:process-serie', serieData),
    uploadSeries: (serieData: SerieForm[]): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:process-series', serieData),
    uploadChapter: async (
      chapterData: ChapterUploadPayload,
    ): Promise<APIResponse<ProcessedChapterResult>> =>
      ipcRenderer.invoke('chapter:upload-chapter', chapterData),
    suggestCovers: async (
      oldPath: string,
      type: LiteratureForm,
    ): Promise<APIResponse<SuggestedCover[]>> =>
      ipcRenderer.invoke('upload:suggest-cover', oldPath, type),

    clearSuggestedCovers: (): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('upload:clear-temp-covers'),
  },

  series: {
    getSeries: async (): Promise<APIResponse<viewData[]>> =>
      ipcRenderer.invoke('serie:get-all'),
    getSerie: async (
      serieName: string,
      literatureForm: string,
    ): Promise<APIResponse<Literatures | TieIn>> =>
      ipcRenderer.invoke('serie:get', serieName, literatureForm),
    createTieIn: async (childSerie: ComicTieIn): Promise<APIResponse<string | null>> =>
      ipcRenderer.invoke('serie:create-TieIn', childSerie),
    serieToCollection: async (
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
  },

  chapters: {
    getChapter: async (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<MediaContent>> =>
      ipcRenderer.invoke('chapter:get-single', serieName, chapter_id),
    saveLastRead: async (
      serieName: string,
      chapter_id: number,
      page_number: number,
      totalPages: number,
      lastCfi?: string,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke(
        'chapter:save-last-read',
        serieName,
        chapter_id,
        page_number,
        totalPages,
        lastCfi,
      ),
    acessLastRead: async (serieId: number): Promise<APIResponse<LastReadResult>> =>
      ipcRenderer.invoke('chapter:acess-last-read', serieId),
    getNextChapter: async (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> =>
      ipcRenderer.invoke('chapter:get-next-chapter', serieName, chapter_id),
    getPrevChapter: async (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> =>
      ipcRenderer.invoke('chapter:get-prev-chapter', serieName, chapter_id),
    reorderChapters: async (
      dataPath: string,
      newOrderIds: number[],
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('chapter:reorder', dataPath, newOrderIds),
    getBySerie: async (serieId: number): Promise<APIResponse<graphSerie[]>> =>
      ipcRenderer.invoke('chapter:get-by-serie', serieId),
  },

  collections: {
    getCollections: async (): Promise<APIResponse<Collection[]>> =>
      ipcRenderer.invoke('collection:get-all'),
    updateCollectionCover: async (
      collectionName: string,
      cover: string,
    ): Promise<APIResponse<Collection[]>> =>
      ipcRenderer.invoke('collection:update-collection-cover', collectionName, cover),
    // quicklyCreate: async (collectionName: string): Promise<APIResponse<boolean>> =>
    //   ipcRenderer.invoke('collection:quickly-create', collectionName),
    // createCollection: async (
    //   collection: CreateCollectionDTO,
    // ): Promise<APIResponse<void>> => ipcRenderer.invoke('collection:create', collection),
    // deleteCollection: async (collectionName: string): Promise<APIResponse<void>> =>
    //   ipcRenderer.invoke('collection:delete', collectionName),
    // updateCollection: async (
    //   collectionName: string,
    //   payload: Partial<Pick<Collection, 'description' | 'coverImage' | 'name'>>,
    // ): Promise<APIResponse<void>> =>
    //   ipcRenderer.invoke('collection:update', collectionName, payload),
    // removeSerie: async (collectionName: string, serieId: number): Promise<boolean> =>
    //   ipcRenderer.invoke('collection:remove-serie', collectionName, serieId),
    // reorderSeries: async (
    //   collectionName: string,
    //   orderedSeriesIds: number[],
    // ): Promise<APIResponse<void>> =>
    //   ipcRenderer.invoke('collection:reorder-series', collectionName, orderedSeriesIds),
    // updateSerieBackground: async (
    //   collectionName: string,
    //   serieId: number,
    //   path: string | null,
    // ): Promise<APIResponse<void>> =>
    //   ipcRenderer.invoke(
    //     'collection:update-serie-background',
    //     collectionName,
    //     serieId,
    //     path,
    //   ),
    // getFavSeries: async (): Promise<APIResponse<Collection>> =>
    //   ipcRenderer.invoke('collection:get-all-fav'),
  },

  userAction: {
    markRead: async (
      dataPath: string,
      chapter_id: number,
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> =>
      ipcRenderer.invoke('chapter:mark-read', dataPath, chapter_id, isRead),
    returnPage: async (
      dataPath: string,
      serieName?: string,
    ): Promise<APIResponse<string>> =>
      ipcRenderer.invoke('chapter:return-page', dataPath, serieName),
    markReadBatch: async (
      dataPath: string,
      chapterIds: number[],
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> =>
      ipcRenderer.invoke('chapter:mark-read-batch', dataPath, chapterIds, isRead),
  },

  download: {
    singleDownload: async (
      dataPath: string,
      chapter_id: number,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:single', dataPath, chapter_id),
    singleRemove: async (
      dataPath: string,
      chapter_id: number,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:delete', dataPath, chapter_id),

    multipleDownload: (dataPath: string, chapterIds: number[]) =>
      ipcRenderer.invoke('donwload:multiple', dataPath, chapterIds),

    readingDownload: async (
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<void>> =>
      ipcRenderer.invoke('download:reading', serieName, chapter_id),
    checkDownload: async (serieName: string, chapter_id: number): Promise<boolean> =>
      ipcRenderer.invoke('download:check', serieName, chapter_id),

    // Novos métodos do DownloadManager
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
    fetchMetadata: async (
      title: string,
      type: 'manga' | 'comic',
      year?: number,
      author?: string,
    ): Promise<APIResponse<ScrapedMetadata[]>> =>
      ipcRenderer.invoke('metadata:fetch', title, type, year, author),
  },
});
