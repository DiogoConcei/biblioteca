import { IpcMain } from 'electron';

import FileManager from '../services/FileManager';
import storageManager from '../services/StorageManager';
import UserManager from '../services/UserManager.ts';
import ManagerFactory from '../services/adapters/ManagerFactory.ts';
import MediaFactory from '../services/adapters/MediaFactory.ts';
import { MarkReadResult } from '../types/history.interfaces.ts';
import { graphChapter } from '@shared/types/serie-model.interfaces';
import {
  GetChapterResponse,
  Literatures,
} from '../types/electron-auxiliar.interfaces.ts';
import { ReadingStatus } from '../../src/shared/types/series.interfaces.ts';
import { APIResponse } from '../types/electron-auxiliar.interfaces.ts';
import CollectionManager from '../services/content/CollectionManager.ts';
import HistoryManager from '../services/persistence/HistoryManager.ts';
import {
  Collection,
  SerieInCollection,
} from '../../src/shared/types/collections.interfaces.ts';
import { LastReadResult, SerieHistoryEntry } from '../types/history.interfaces.ts';
import ImageManager from '../services/processing/ImageManager.ts';
import { TieIn } from '../types/tieIn.interfaces.ts';
import { MediaContent } from '../types/media.interfaces.ts';

export default function chaptersHandlers(ipcMain: IpcMain) {
  const fileManager = new FileManager();
  const userManager = new UserManager();
  const historyManager = new HistoryManager();
  const collectionManager = new CollectionManager();
  const imageManager = new ImageManager();

  const buildMarkReadResult = async (): Promise<MarkReadResult> => {
    const history = await historyManager.getHistory();
    const rawRecents = await collectionManager.updateRecentCollection(history.summaries);

    if (!rawRecents) throw new Error('Falha em receber recentes');

    const resolvedSeries: SerieInCollection[] = await Promise.all(
      rawRecents.series.map(async (r) => ({
        ...r,
        coverImage: await imageManager.getMediaUrl(r.coverImage),
      })),
    );

    const recents: Collection = {
      ...rawRecents,
      coverImage: await imageManager.getMediaUrl(rawRecents.coverImage),
      series: resolvedSeries,
    };

    const resolvedHistory: SerieHistoryEntry[] = await Promise.all(
      history.summaries.map(async (entry) => ({
        ...entry,
        coverImage: await imageManager.getMediaUrl(entry.coverImage),
      })),
    );

    return { recents, history: resolvedHistory };
  };

  ipcMain.handle(
    'chapter:mark-read',
    async (
      _event,
      dataPath: string,
      chapter_id: number,
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> => {
      try {
        await userManager.markRead(dataPath, chapter_id, isRead);
        return { success: true, data: await buildMarkReadResult() };
      } catch (e) {
        console.error(`Falha em marcar como lido: ${e}`);
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:mark-read-batch',
    async (
      _event,
      dataPath: string,
      chapterIds: number[],
      isRead: boolean,
    ): Promise<APIResponse<MarkReadResult>> => {
      try {
        if (!Array.isArray(chapterIds) || chapterIds.length === 0) {
          throw new Error('Nenhum capítulo informado');
        }

        const serie = await storageManager.readSerieData<Literatures>(dataPath);
        if (!serie) throw new Error(`Série não encontrada: ${dataPath}`);

        await historyManager.historyControlBatch(serie, chapterIds, isRead);

        return { success: true, data: await buildMarkReadResult() };
      } catch (e) {
        console.error(`Falha em marcar capítulos em lote: ${e}`);
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:get-single',
    async (
      _event,
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<MediaContent>> => {
      try {
        const dataPath = await fileManager.getDataPath(serieName);

        if (!dataPath)
          throw new Error(`dataPath is undefined for serieName: ${serieName}`);

        const serieData = await storageManager.readSerieData(dataPath);

        if (!serieData) throw new Error(`Série não encontrada: ${serieName}`);

        const chapter = serieData.chapters.find(
          (c) => Number(c.id) === Number(chapter_id),
        );
        if (!chapter) throw new Error(`Capítulo ${chapter_id} não encontrado`);

        const adapter = MediaFactory.getAdapter(chapter.chapterPath);
        const content = await adapter.getPages(chapter.chapterPath);

        return {
          success: true,
          data: content,
        };
      } catch (e) {
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:save-last-read',
    async (
      _event,
      serieName: string,
      chapter_id: number,
      page_number: number,
      totalPages: number,
      cfi?: string,
    ): Promise<APIResponse<LastReadResult>> => {
      try {
        const dataPath = await fileManager.getDataPath(serieName);

        if (!dataPath) throw new Error('Caminho da série não encontrado');

        const serieData = (await storageManager.readSerieData(dataPath)) as Literatures;

        if (!serieData.chapters.length) throw new Error('Capítulos não encontrados');

        let chapterFound = false;

        const updatedChapters = serieData.chapters.map((chapter) => {
          if (Number(chapter.id) !== Number(chapter_id)) return chapter;

          chapterFound = true;

          const isLastPage = page_number >= totalPages - 1;

          return {
            ...chapter,
            page: {
              ...chapter.page,
              lastPageRead: Math.max(chapter.page?.lastPageRead ?? 0, page_number),
              lastCfi: cfi || chapter.page.lastCfi,
            },
            isRead: chapter.isRead || isLastPage,
          };
        });

        if (!chapterFound) return { success: false, error: 'Capítulo não encontrado' };

        const updatedReadingData = {
          ...serieData.readingData,
          lastChapterId: Math.max(serieData.readingData.lastChapterId ?? 0, chapter_id),
        };

        const updatedChaptersRead = updatedChapters.filter((c) => c.isRead).length;

        let updatedStatus = serieData.metadata.status;
        if (updatedChaptersRead === serieData.totalChapters) {
          updatedStatus = ReadingStatus.COMPLETED;
        } else if (
          updatedStatus === ReadingStatus.COMPLETED &&
          updatedChaptersRead < serieData.totalChapters
        ) {
          updatedStatus = ReadingStatus.IN_PROGRESS;
        }

        const updatedSerieData: Literatures = {
          ...serieData,
          chapters: updatedChapters,
          chaptersRead: updatedChaptersRead,
          readingData: updatedReadingData,
          metadata: {
            ...serieData.metadata,
            status: updatedStatus,
          },
        };

        await storageManager.writeData(updatedSerieData);

        return { success: true };
      } catch (e) {
        console.error('Erro ao salvar última página lida:', e);
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:acess-last-read',
    async (
      _event,
      serieId: number,
    ): Promise<APIResponse<{ url: string; serie: Literatures | TieIn }>> => {
      try {
        let serie = await storageManager.searchSerieById(serieId);

        if (!serie) {
          return { success: false, error: `Série com ID ${serieId} não foi encontrada.` };
        }

        if (!serie.chapters?.length) {
          return { success: false, error: 'Esta série não possui capítulos.' };
        }

        // 1) Qual capítulo abrir?
        const events = await historyManager.getReadEvents();
        const lastEvent = events.find((e) => e.serieId === serieId);

        const target =
          serie.chapters.find((c) => c.id === lastEvent?.chapterId) ?? serie.chapters[0];

        // 2) Ele já está extraído?
        if (target.isDownloaded !== 'downloaded') {
          await ManagerFactory.get(serie.literatureForm).createChapterById(
            serie.dataPath,
            target.id,
          );

          // createChapterById leu e gravou o JSON por conta própria:
          // o objeto `serie` que temos em memória ficou desatualizado.
          const fresh = await storageManager.readSerieData(serie.dataPath);
          if (!fresh) throw new Error('Falha ao recarregar a série após o download.');
          serie = fresh;
        }

        // 3) Monta a URL com os dados do próprio capítulo
        const url = userManager.mountChapterUrl(
          serie,
          target.id,
          target.name,
          target.page.lastPageRead,
          target.isRead,
        );

        return { success: true, data: { url, serie } };
      } catch (e) {
        console.error(`Erro ao acessar último capítulo lido: ${e}`);
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:get-next-chapter',
    async (
      _event,
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> => {
      try {
        const dataPath = await fileManager.getDataPath(serieName);

        const serieData = await storageManager.readSerieData(dataPath!);

        if (!serieData) {
          return { success: false, error: `Falha em recuperar dados` };
        }

        const nextChapter = serieData.chapters.find(
          (chapter) => Number(chapter.id) === Number(chapter_id),
        );

        if (!nextChapter) {
          return { success: false, error: `Capítulo ${chapter_id} não encontrado` };
        }

        const url = userManager.mountChapterUrl(
          serieData,
          nextChapter.id,
          nextChapter.name,
          nextChapter.page.lastPageRead,
          nextChapter.isRead,
        );

        return {
          success: true,
          data: { url },
        };
      } catch (e) {
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:get-prev-chapter',
    async (
      _event,
      serieName: string,
      chapter_id: number,
    ): Promise<APIResponse<{ url: string }>> => {
      try {
        const dataPath = await fileManager.getDataPath(serieName);

        const serieData = await storageManager.readSerieData(dataPath!);

        if (!serieData) {
          return { success: false, error: `Falha em recuperar dados` };
        }

        const prevChapter = serieData.chapters.find(
          (chapter) => Number(chapter.id) === Number(chapter_id),
        );

        if (!prevChapter) {
          return { success: false, error: `Capítulo ${chapter_id} não encontrado` };
        }

        const url = userManager.mountChapterUrl(
          serieData,
          prevChapter.id,
          prevChapter.name,
          prevChapter.page.lastPageRead,
          prevChapter.isRead,
        );

        return {
          success: true,
          data: { url },
        };
      } catch (e) {
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:reorder',
    async (
      _event,
      dataPath: string,
      newOrderIds: number[],
    ): Promise<APIResponse<void>> => {
      try {
        const serie = await storageManager.readSerieData<Literatures>(dataPath);
        if (!serie || !serie.chapters) {
          throw new Error('Série ou capítulos não encontrados.');
        }

        const chaptersMap = new Map(serie.chapters.map((c) => [c.id, c]));

        const reorderedChapters = newOrderIds
          .map((id) => chaptersMap.get(id))
          .filter((c): c is Literatures['chapters'][0] => !!c);

        if (reorderedChapters.length !== serie.chapters.length) {
          throw new Error('Inconsistência na quantidade de capítulos reordenados.');
        }

        reorderedChapters.forEach((chapter, index) => {
          chapter.id = index + 1;
        });

        serie.chapters = reorderedChapters;
        serie.totalChapters = reorderedChapters.length;

        await storageManager.writeData(serie);
        return { success: true };
      } catch (e) {
        console.error(`Erro ao reordenar capítulos: ${e}`);
        return { success: false, error: String(e) };
      }
    },
  );

  ipcMain.handle(
    'chapter:get-by-serie',
    async (_event, serieId: number): Promise<APIResponse<graphChapter[]>> => {
      try {
        // 1. Busca a série completa usando o Manager (ele cuida do cache e do disco)
        const serie = await storageManager.searchSerieById(serieId);

        // 2. Se a série não existir, retorna um erro controlado
        if (!serie) {
          return {
            success: false,
            error: `Série com ID ${serieId} não foi encontrada.`,
          };
        }

        // 3. Pega os capítulos da série (garantindo que seja um array vazio se vier undefined)
        const chapters = serie.chapters || [];

        // 4. Retorna os dados com sucesso
        return {
          success: true,
          data: chapters,
        };
      } catch (error) {
        console.error(`Erro no IPC chapter:get-by-serie (ID: ${serieId}):`, error);
        return {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'Erro desconhecido ao buscar capítulos.',
        };
      }
    },
  );
}
