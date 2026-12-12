import path from 'path';
import fse from 'fs-extra';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import { SerieForm } from '../../../src/shared/types/series.interfaces.ts';
import { graphChapter, graphSerie } from '@shared/types/serie-model.interfaces';
import { Literatures } from '../../types/electron-auxiliar.interfaces';
import type { StorageManager } from '../StorageManager';
import ImageManager from '../processing/ImageManager.ts';
import LibrarySystem from './LibrarySystem';
import FileManager from '../FileManager';
import CollectionManager from '../content/CollectionManager.ts';
import ArchiveManager from '../processing/ArchiveManager.ts';
import PdfManager from '../processing/PdfManager.ts';
import {
  ChapterUploadPayload,
  FailedItem,
  ProcessedChapterResult,
} from '../../types/upload.interfaces.ts';
import DownloadLock from '../persistence/DownloadLock.ts';
import { DownloadBatchResult } from '../../types/electron-auxiliar.interfaces';

export default abstract class GraphSerie<
  T extends graphSerie<C>,
  C extends graphChapter,
> extends LibrarySystem {
  protected abstract storageManager: StorageManager;
  protected abstract imageManager: ImageManager;
  protected abstract fileManager: FileManager;
  protected abstract collectionManager: CollectionManager;
  protected abstract archiveManager: ArchiveManager;
  protected abstract pdfManager: PdfManager;

  protected async processCovers(serieData: T): Promise<void> {
    const isImg = await this.imageManager.isImage(serieData.coverImage);

    if (isImg) {
      serieData.coverImage = await this.imageManager.normalizeImage(
        serieData.coverImage,
        path.join(this.showcaseImages, serieData.name),
      );
    }
  }

  protected async processBackground(serieData: T): Promise<void> {
    const isImg = await this.imageManager.isImage(serieData.backgroundImage);

    if (isImg) {
      serieData.backgroundImage = await this.imageManager.normalizeImage(
        serieData.backgroundImage,
        path.join(this.backgroundImages, serieData.name),
      );
    }
  }

  protected async generateChapter(serieName: string, chapter: graphChapter) {
    if (!chapter.chapterPath) {
      throw new Error(`Capítulo "${chapter.name}" sem chapterPath.`);
    }

    const normalized = path.resolve(chapter.archivesPath);
    const ext = path.extname(normalized);
    const chapterOut = chapter.chapterPath;

    try {
      if (ext === '.pdf') {
        await this.pdfManager.convertPdf_overdrive(normalized, chapterOut);
      } else {
        await this.archiveManager.extractWith7zip(normalized, chapterOut);
      }
    } catch (e) {
      console.error(`Erro ao processar os capítulos em "${chapter.name}":`, e);
      throw e;
    } finally {
      await this.imageManager.normalizeChapter(chapterOut);
    }
  }
  protected async createNewChapter(
    filesPath: string[],
    chapters: C[],
    serieName: string,
    chaptersPath: string,
  ) {
    const chapterMap = new Map(chapters.map((ch) => [ch.archivesPath, ch]));
    const existingPaths = chapters.map((ch) => ch.archivesPath);
    const allPaths = [...existingPaths, ...filesPath];
    const orderedPaths = await this.orderChapters(allPaths);

    let nextId = chapters.reduce((max, ch) => Math.max(max, ch.id), 0) + 1;

    const result: graphChapter[] = await Promise.all(
      orderedPaths.map(async (chapterPath) => {
        const exits = chapterMap.get(chapterPath);

        if (exits) {
          return exits;
        }

        await this.fileManager.moveChapter(
          chapterPath,
          path.join(this.userLibrary, serieName, path.basename(chapterPath)),
        );

        const newChapter = await this.createChapter(
          serieName,
          chaptersPath,
          chapterPath,
          nextId++,
        );
        return newChapter;
      }),
    );

    return result;
  }

  protected mountMetadata(serie: SerieForm): graphSerie['metadata'] {
    return {
      status: serie.readingStatus,
      collections: serie.collections,
      recommendedBy: '',
      originalOwner: '',
      lastDownload: 0,
      rating: 0,
      isFavorite: serie.collections.includes('Favoritos'),
      privacy: serie.privacy,
      autoBackup: serie.autoBackup,
      viewMode: serie.viewMode ?? 'padrão-do-seu-enum',
    };
  }

  protected async destroyChapter(chapter: graphChapter, root: string) {
    if (!chapter.chapterPath) return;
    await this.fileManager.removeChapterDir(chapter.chapterPath, root);
  }

  async createChapter(
    serieName: string,
    chaptersPath: string,
    archivePath: string,
    id: number,
  ): Promise<graphChapter> {
    const fileName = path
      .basename(archivePath, path.extname(archivePath))
      .replaceAll('#', '');
    return {
      ...this.mountEmptyChapter(serieName, fileName),
      id,
      order: id,
      chapterNumber: { label: String(id), value: id },
      sanitizedName: this.fileManager.sanitizeFilename(fileName),
      chapterPath: this.fileManager.buildChapterDir(chaptersPath, fileName),
      archivesPath: archivePath,
    };
  }

  async deleteChapterById(dataPath: string, chapter_id: number) {
    const serie = await this.storageManager.readSerieData<T>(dataPath);
    if (!serie) throw new Error('Série não encontrada.');

    const chapter = serie.chapters.find((c) => c.id === chapter_id);
    if (!chapter) throw new Error(`Capitulo com id ${chapter_id} nao foi encontrado.`);

    await this.destroyChapter(chapter, serie.chaptersPath);

    chapter.isDownloaded = 'not_downloaded';
    await this.storageManager.writeData(serie);
  }

  async getChapter(dataPath: string, chapter_id: number): Promise<string[]> {
    const serie = await this.storageManager.readSerieData<T>(dataPath);

    if (!serie) {
      throw new Error('Série não encontrada.');
    }

    if (!serie.chapters?.length) {
      throw new Error('Nenhum capítulo encontrado.');
    }

    const chapter = serie.chapters.find((chap) => chap.id === chapter_id);

    if (!chapter?.chapterPath) {
      throw new Error('Capítulo não encontrado ou caminho inválido.');
    }

    const imageFiles = await this.fileManager.searchImages(chapter.chapterPath);

    const validations = await Promise.all(
      imageFiles.map((f) => this.imageManager.isImage(f)),
    );

    if (validations.some((valid) => !valid)) {
      throw new Error('Arquivos inválidos encontrados no capítulo.');
    }

    const encodedImages = imageFiles.map((file) => this.imageManager.getMediaUrl(file));

    return encodedImages;
  }

  async updateChapters(
    serie: Literatures,
    payload: ChapterUploadPayload,
  ): Promise<ProcessedChapterResult> {
    const existing = serie.chapters as C[];
    let tempId = existing.reduce((max, c) => Math.max(max, c.id), 0) + 1;

    const created: { chapter: C; sourcePath: string }[] = [];
    const failed: FailedItem[] = [];

    for (const item of payload.chapters) {
      const dest = path.join(
        this.userLibrary,
        serie.name,
        path.basename(item.sourcePath),
      );
      try {
        await this.fileManager.moveChapter(item.sourcePath, dest);

        const raw = (await this.createChapter(
          serie.name,
          serie.chaptersPath,
          dest,
          tempId++,
        )) as C;
        raw.name = item.label;
        raw.order = item.order;

        const processed = (await this.postProcessChapters(raw)) as C;
        created.push({ chapter: processed, sourcePath: item.sourcePath });
      } catch (e) {
        console.error(`Falha ao processar "${item.sourcePath}":`, e);
        failed.push({
          path: item.sourcePath,
          reason: e instanceof Error ? e.message : String(e),
        });
        await this.fileManager.moveChapter(dest, item.sourcePath);
      }
    }

    if (created.length === 0) return { succeeded: [], failed };

    const merged = [...existing, ...created.map((c) => c.chapter)].sort(
      (a, b) => a.order - b.order,
    );
    const idMap = new Map(merged.map((c, i) => [c.id, i + 1]));
    merged.forEach((c, i) => {
      const position = i + 1;
      c.id = position;
      c.order = position;
      c.chapterNumber = { label: String(position), value: position };
    });
    serie.readingData.lastChapterId =
      idMap.get(serie.readingData.lastChapterId) ?? serie.readingData.lastChapterId;
    serie.metadata.lastDownload =
      idMap.get(serie.metadata.lastDownload) ?? serie.metadata.lastDownload;

    serie.chapters = merged;
    serie.totalChapters = merged.length;
    await this.storageManager.writeData(serie);

    return { succeeded: created.map((c) => c.sourcePath), failed };
  }

  async createChapterById(dataPath: string, chapter_id: number) {
    const serie = await this.storageManager.readSerieData<T>(dataPath);

    if (!serie) {
      throw new Error('Série não encontrada.');
    }

    const chapterToProcess = serie.chapters.find((chapter) => chapter.id === chapter_id);

    if (!chapterToProcess) {
      throw new Error(`Capitulo com id ${chapter_id} nao foi encontrado.`);
    }

    await this.generateChapter(serie.name, chapterToProcess);

    chapterToProcess.isDownloaded = 'downloaded';
    serie.metadata.lastDownload = chapterToProcess.id;
    await this.storageManager.writeData(serie);
  }

  async createMultipleChapters(
    dataPath: string,
    chapterIds: number[],
  ): Promise<DownloadBatchResult> {
    const serie = await this.storageManager.readSerieData<T>(dataPath);

    if (!serie) throw new Error('Série não encontrada.');
    if (!serie.chapters?.length) throw new Error('Serie não possui capitulos.');

    const wanted = new Set(chapterIds);
    const found = serie.chapters.filter((c) => wanted.has(c.id));
    const foundIds = new Set(found.map((c) => c.id));

    const done: number[] = found
      .filter((c) => c.isDownloaded === 'downloaded')
      .map((c) => c.id);
    const failed: number[] = chapterIds.filter((id) => !foundIds.has(id));
    const pending = found.filter((c) => c.isDownloaded !== 'downloaded');

    const acquired = new Set(
      DownloadLock.acquire(
        dataPath,
        pending.map((c) => c.id),
      ),
    );
    const busy = pending.filter((c) => !acquired.has(c.id)).map((c) => c.id);
    const targets = pending.filter((c) => acquired.has(c.id));

    try {
      const results = await Promise.allSettled(
        targets.map(async (chapter) => {
          await this.generateChapter(serie.name, chapter);
        }),
      );

      const succeeded: number[] = [];
      results.forEach((result, index) => {
        const id = targets[index].id;
        if (result.status === 'fulfilled') {
          succeeded.push(id);
        } else {
          failed.push(id);
          console.error(`Falha ao baixar o capítulo ${id}:`, result.reason);
        }
      });

      if (succeeded.length > 0) {
        await DownloadLock.runExclusive(dataPath, async () => {
          const fresh = (await this.storageManager.readSerieData<T>(dataPath)) ?? serie;
          const ok = new Set(succeeded);

          for (const chapter of fresh.chapters ?? []) {
            if (ok.has(chapter.id)) chapter.isDownloaded = 'downloaded';
          }

          await this.storageManager.writeData(fresh);
        });

        done.push(...succeeded);
      }
    } finally {
      DownloadLock.release(dataPath, [...acquired]);
    }

    return { done, failed, busy };
  }

  async save(serie: T): Promise<void> {
    await this.storageManager.writeData(serie);
  }

  async createSerie(serie: SerieForm): Promise<void> {
    const serieData = await this.processSerieData(serie);

    await this.processCovers(serieData);
    await this.processBackground(serieData);

    await this.collectionManager.initializeCollections(
      serieData,
      serieData.metadata.collections,
    );

    await this.updateSystem(serieData, serie.oldPath);
  }

  async updateSystem(serieData: T, oldPath: string) {
    await this.fileManager.localUpload(serieData, oldPath);
    await this.storageManager.writeData(serieData);
  }

  abstract mountEmptyChapter(serieName: string, fileName: string): graphChapter;

  abstract orderChapters(filesPath: string[]): Promise<string[]>;

  abstract postProcessChapters(chapter: graphChapter): Promise<graphChapter>;

  abstract processSerieData(serie: SerieForm): Promise<T>;
}
