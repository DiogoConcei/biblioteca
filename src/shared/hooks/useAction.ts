import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Chapter } from '@/features/libraryBrowser/types/chapter.interfaces';
import { TieIn, ComicTieIn } from '@shared/types/tieIn.interfaces';
import { useUIStore } from '../store/useUIStore';
import useSerieStore, { StoreSerie } from '../store/useSerieStore';
import {
  LiteratureChapter,
  Literatures,
} from '@shared/types/serie-model.interfaces';
import { useHistoryStore } from '../store/useHistoryStore';
import useCollection from './useCollection';
import { useCollectionStore } from '../store/useCollectionStore';
import { extractErrorMessage, notifyIpcError } from '../utils/toast';

export default function useAction() {
  const serie = useSerieStore((state) => state.serie) as Literatures | TieIn;
  const clearSerie = useSerieStore((state) => state.clearSerie);
  const updateChapter = useSerieStore((state) => state.updateChapter);
  const updateSerie = useSerieStore((state) => state.updateSerie);
  const setLoading = useUIStore((state) => state.setLoading);
  const setError = useUIStore((state) => state.setError);
  const navigate = useNavigate();
  const setSerie = useSerieStore((state) => state.setSerie);
  const upsertRecent = useHistoryStore((s) => s.upsertRecent);
  const setRecentHistory = useHistoryStore((s) => s.setRecentHistory);
  const setCollection = useCollectionStore((s) => s.setCollection);
  const updateSerieInCollection = useCollectionStore((s) => s.updateSerieInCollection);
  const { updateFav } = useCollection();

  const ratingSerie = async (
    e: React.MouseEvent,
    serie: StoreSerie,
    rating: number,
  ): Promise<void> => {
    e.stopPropagation();

    const originalRating = serie.metadata.rating;

    updateSerie('metadata.rating', rating);

    try {
      const response = await window.electronAPI.series.ratingSerie(
        serie.dataPath,
        rating,
      );

      if (!response.success) {
        updateSerie('metadata.rating', originalRating || 0);
        notifyIpcError(response, 'Falha ao atualizar avaliação.');
        return;
      }
      toast.success('Avaliação atualizada.');
    } catch (e: unknown) {
      updateSerie('metadata.rating', originalRating || 0);
      console.error('Falha em realizar ação', e);
      toast.error(extractErrorMessage(e, 'Falha ao atualizar avaliação.'));
    }
  };

  const markAsRead = async (
    e: React.MouseEvent,
    selectedChapter: LiteratureChapter,
  ): Promise<boolean> => {
    e.stopPropagation();

    const originalRead = selectedChapter.isRead;

    if (serie) {
      const newValue = serie.chaptersRead + (selectedChapter.isRead ? -1 : 1);
      updateSerie('chaptersRead', newValue);
      updateSerie('readingData.lastChapterId', selectedChapter.id);

      if (newValue === serie.totalChapters) {
        updateSerie('metadata.status', 'Completo');
      } else if (newValue > 0) {
        updateSerie('metadata.status', 'Em andamento');
      } else {
        updateSerie('metadata.status', 'Pendente');
      }
    }

    updateChapter(selectedChapter.id, 'isRead', !originalRead);

    if (!originalRead && serie) {
      const { chapters } = useSerieStore.getState();
      upsertRecent({
        serieId: serie.id,
        serieName: serie.name,
        coverImage: serie.coverImage,
        literatureForm: serie.literatureForm,
        lastChapterId: selectedChapter.id,
        lastChapterLabel: selectedChapter.chapterNumber.label,
        lastReadAt: new Date().toISOString(),
        chaptersRead: chapters.filter((c) => c.isRead).length,
        totalChapters: serie.totalChapters,
        lastOpenedAt: serie.readingData.lastOpenedAt,
        lastOpenedChapterId: serie.readingData.lastOpenedChapterId,
      });
    }

    try {
      const response = await window.electronAPI.chapters.markRead(
        serie.dataPath,
        selectedChapter.id,
        !originalRead,
      );

      if (!response.success) {
        updateChapter(selectedChapter.id, 'isRead', originalRead);
        notifyIpcError(response, 'Falha ao atualizar status do capítulo.');
        return false;
      }

      updateSerieInCollection(serie);
      if (response.data) {
        setCollection(response.data.recents);
        setRecentHistory(response.data.history);
      }
      return true;
    } catch (e: unknown) {
      updateChapter(selectedChapter.id, 'isRead', originalRead);
      toast.error(extractErrorMessage(e, 'Falha ao atualizar status do capítulo.'));
      return false;
    }
  };

  const openChapter = async (
    e: React.MouseEvent,
    selectedChapter: LiteratureChapter,
    selectedPage?: number,
  ): Promise<void> => {
    e.stopPropagation();
    const { name: serieName, id: serieId } = serie;
    const { name: chapterName, id: chapterId, page, isRead } = selectedChapter;
    const result = await window.electronAPI.history.addToHistory(
      serie.dataPath,
      chapterId,
    );

    if (!result.success) {
      setError(`Não foi possível registar a série no histórico de recentes`);
    }

    updateSerie('readingData.lastChapterId', chapterId);
    updateSerie('readingData.lastReadAt', new Date().toISOString());

    if (serie.metadata.status === 'Pendente') {
      updateSerie('metadata.status', 'Em andamento');
    }

    const targetPage = selectedPage ?? page ?? 0;

    navigate(
      `/${encodeURIComponent(serieName)}/${serieId}/${encodeURIComponent(
        chapterName,
      )}/${chapterId}/${targetPage}/${isRead}`,
      { state: { fromStart: selectedPage === 0 } },
    );
  };

  const OpenLastChapter = async (
    e: React.MouseEvent<HTMLButtonElement | SVGElement>,
    serieId: number = serie.id,
  ): Promise<void> => {
    e.preventDefault();
    setLoading(true);

    const response = await window.electronAPI.chapters.acessLastRead(serieId);

    if (!response.success || !response.data) {
      setLoading(false);
      return setError(`${response.error}`);
    }

    const { url, serie } = response.data;

    setSerie(serie);

    if (url) {
      navigate(url);
      setLoading(false);
    } else {
      setLoading(false);
      setError('URL do último capítulo não encontrada.');
    }
  };

  const openTieIn = async (tieIn: ComicTieIn): Promise<void> => {
    setLoading(true);
    try {
      const response = await window.electronAPI.series.createTieIn(tieIn);

      if (!response.success || !response.data) {
        notifyIpcError(response, 'Falha ao abrir Tie-In.');
        return;
      }

      clearSerie();
      const url = response.data;
      navigate(url);
    } catch (error: unknown) {
      toast.error(extractErrorMessage(error, 'Falha ao abrir Tie-In.'));
    } finally {
      setLoading(false);
    }
  };

  const favoriteSerie = async (isFav: boolean): Promise<void> => {
    const newFavoriteStatus = !isFav;
    updateSerie('metadata.isFavorite', newFavoriteStatus);
    const response = await updateFav(serie, newFavoriteStatus);

    if (!response) {
      updateSerie('metadata.isFavorite', isFav);
    }
  };

  const markReadUntil = async (target: Chapter): Promise<boolean> => {
    const { serie, chapters, setChapters } = useSerieStore.getState();
    if (!serie) return false;

    const ids = new Set(
      chapters.filter((c) => c.order <= target.order && !c.isRead).map((c) => c.id),
    );

    if (ids.size === 0) return true;

    setChapters(chapters.map((c) => (ids.has(c.id) ? { ...c, isRead: true } : c)));

    const revert = () =>
      setChapters(
        useSerieStore
          .getState()
          .chapters.map((c) => (ids.has(c.id) ? { ...c, isRead: false } : c)),
      );

    try {
      const response = await window.electronAPI.chapters.markReadBatch(
        serie.dataPath,
        [...ids],
        true,
      );

      if (!response.success) {
        revert();
        notifyIpcError(response, 'Falha ao marcar capítulos como lidos.');
        return false;
      }

      updateSerieInCollection(serie);
      if (response.data) {
        setCollection(response.data.recents);
        setRecentHistory(response.data.history);
      }
      toast.success('Capítulos marcados como lidos.');
      return true;
    } catch (error: unknown) {
      revert();
      toast.error(extractErrorMessage(error, 'Falha ao marcar capítulos como lidos.'));
      return false;
    }
  };

  const markUnreadFrom = async (target: Chapter): Promise<boolean> => {
    const { serie, chapters, setChapters } = useSerieStore.getState();
    if (!serie) return false;

    const ids = new Set(
      chapters.filter((c) => c.order >= target.order && c.isRead).map((c) => c.id),
    );

    if (ids.size === 0) return true;

    setChapters(chapters.map((c) => (ids.has(c.id) ? { ...c, isRead: false } : c)));

    const revert = () =>
      setChapters(
        useSerieStore
          .getState()
          .chapters.map((c) => (ids.has(c.id) ? { ...c, isRead: true } : c)),
      );

    try {
      const response = await window.electronAPI.chapters.markReadBatch(
        serie.dataPath,
        [...ids],
        false,
      );

      if (!response.success) {
        revert();
        notifyIpcError(response, 'Falha ao desmarcar capítulos lidos.');
        return false;
      }

      updateSerieInCollection(serie);
      if (response.data) {
        setCollection(response.data.recents);
        setRecentHistory(response.data.history);
      }
      toast.success('Capítulos marcados como não lidos.');
      return true;
    } catch (error: unknown) {
      revert();
      toast.error(extractErrorMessage(error, 'Falha ao desmarcar capítulos lidos.'));
      return false;
    }
  };

  return {
    ratingSerie,
    markAsRead,
    openChapter,
    openTieIn,
    OpenLastChapter,
    favoriteSerie,
    markReadUntil,
    markUnreadFrom,
  };
}
