import { LiteratureChapter } from '@shared/types/serie-model.interfaces';
import {
  APIResponse,
  CHAPTER_BUSY,
} from '../../../electron/types/electron-auxiliar.interfaces';
import useSerieStore from '../store/useSerieStore';
import { DownloadStatus } from '../types/components.interfaces';
import { useUIStore } from '../store/useUIStore';

export default function useDownload() {
  const updateChapter = useSerieStore((state) => state.updateChapter);
  const setError = useUIStore((state) => state.setError);
  const getFresh = (chapter: LiteratureChapter): LiteratureChapter =>
    useSerieStore.getState().chapters.find((c) => c.id === chapter.id) ?? chapter;
  const setStatus = (ids: number[], status: DownloadStatus) =>
    ids.forEach((id) => updateChapter(id, 'isDownloaded', status));

  const downloadIndividual = async (
    e: React.MouseEvent,
    selectedChapter: LiteratureChapter,
  ): Promise<void> => {
    e.stopPropagation();

    const fresh = getFresh(selectedChapter);

    if (fresh.isDownloaded === 'downloading') return;

    if (fresh.isDownloaded === 'downloaded') await runRemove(fresh);
    else await runDownload(fresh);
  };

  const runRemove = async (chapter: LiteratureChapter): Promise<boolean> => {
    const { serie } = useSerieStore.getState();
    if (!serie) return false;

    setStatus([chapter.id], 'downloading');

    try {
      const res: APIResponse<void> = await window.electronAPI.download.singleRemove(
        serie.dataPath,
        chapter.id,
      );

      if (!res.success) {
        setStatus([chapter.id], 'downloaded');
        if (res.error !== CHAPTER_BUSY) setError('Falha ao remover o capítulo');
        return false;
      }

      setStatus([chapter.id], 'not_downloaded');
      return true;
    } catch {
      setError('Falha ao remover o capítulo');
      setStatus([chapter.id], 'downloaded');
      return false;
    }
  };

  const runDownload = async (chapter: LiteratureChapter): Promise<boolean> => {
    const { serie } = useSerieStore.getState();
    if (!serie) return false;

    setStatus([chapter.id], 'downloading');

    try {
      const res = await window.electronAPI.download.singleDownload(
        serie.dataPath,
        chapter.id,
      );
      const ok = typeof res === 'boolean' ? res : !!res?.success;

      if (!ok) {
        setStatus([chapter.id], 'not_downloaded');
        const busy = typeof res !== 'boolean' && res?.error === CHAPTER_BUSY;
        if (!busy) setError('Falha ao baixar capítulo');
        return false;
      }

      setStatus([chapter.id], 'downloaded');
      return true;
    } catch {
      setError('Falha ao baixar capítulo');
      setStatus([chapter.id], 'not_downloaded');
      return false;
    }
  };

  const downloadInReading = async (
    readingChapter: LiteratureChapter,
  ): Promise<boolean> => {
    if (
      readingChapter.isDownloaded === 'downloaded' ||
      readingChapter.isDownloaded === 'downloading'
    )
      return true;

    updateChapter(readingChapter.id, 'isDownloaded', 'downloading');

    try {
      const response: APIResponse<void> =
        await window.electronAPI.download.readingDownload(
          readingChapter.serieName,
          readingChapter.id,
        );

      if (!response.success) {
        if (response.error !== CHAPTER_BUSY) setError('Falha ao baixar capítulo');
        updateChapter(readingChapter.id, 'isDownloaded', 'not_downloaded');
        return false;
      }

      updateChapter(readingChapter.id, 'isDownloaded', 'downloaded');
      return true;
    } catch {
      updateChapter(readingChapter.id, 'isDownloaded', 'not_downloaded');
      return false;
    }
  };

  const downloadMultipleChapters = async (chapterIds: number[]): Promise<boolean> => {
    const { serie } = useSerieStore.getState();
    if (!serie) return false;

    const eligible = chapterIds.filter((id) => {
      const current = useSerieStore.getState().chapters.find((c) => c.id === id);
      return (
        !!current &&
        current.isDownloaded !== 'downloaded' &&
        current.isDownloaded !== 'downloading'
      );
    });
    if (eligible.length === 0) return true;

    setStatus(eligible, 'downloading');

    try {
      const response = await window.electronAPI.download.multipleDownload(
        serie.dataPath,
        eligible,
      );
      const result = response.data;
      if (!response.success || !result) throw new Error(response.error);

      setStatus(result.done, 'downloaded');
      setStatus(result.failed, 'not_downloaded');

      if (result.failed.length > 0) {
        setError(`Falha ao baixar ${result.failed.length} capítulo(s)`);
        return false;
      }
      return true;
    } catch {
      setStatus(eligible, 'not_downloaded');
      setError('Falha ao baixar múltiplos capítulos');
      return false;
    }
  };

  const ensureDownloaded = async (chapter: LiteratureChapter): Promise<boolean> => {
    const fresh = getFresh(chapter);

    if (fresh.isDownloaded === 'downloaded') return true;
    if (fresh.isDownloaded === 'downloading') return false;

    return runDownload(fresh);
  };

  return {
    downloadInReading,
    downloadIndividual,
    downloadMultipleChapters,
    ensureDownloaded,
  };
}
