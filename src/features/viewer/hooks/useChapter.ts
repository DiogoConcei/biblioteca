import { useEffect, useState, useMemo } from 'react';

import { useUIStore } from '../../../shared/store/useUIStore';
import useSerieStore from '../../../shared/store/useSerieStore';
import {
  APIResponse,
  ChapterView,
} from '../../../../electron/types/electron-auxiliar.interfaces';
import {
  ChapterResource,
  MediaContent,
  MediaType,
} from '../../../../electron/types/media.interfaces';
import { ReadingState } from '@shared/types/serie-model.interfaces';

export default function useChapter(
  serieName: string,
  serieId: number,
  chapterId: number,
) {
  const setError = useUIStore((state) => state.setError);

  const chapters = useSerieStore((state) => state.chapters);
  const chapter = chapters.find((c) => c.id === chapterId);

  const [pages, setPages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mediaType, setMediaType] = useState<MediaType>('graph');
  const [currentPage, setCurrentPage] = useState(0);
  const [originalPath, setOriginalPath] = useState<string | undefined>();
  const [lastCfi, setLastCfi] = useState<string | undefined>();
  const [lastPageRead, setLastPageRead] = useState<number | undefined>();

  useEffect(() => {
    const fetchChapter = async () => {
      setIsLoading(true);
      setError(null);
      setPages([]);

      try {
        const response: APIResponse<{
          content: MediaContent;
          reading: ReadingState | null;
        }> = await window.electronAPI.chapters.getChapter(serieName, chapterId);

        if (!response.success || !response.data) {
          setError('Falha em carregar os dados do capítulo :)');
          return;
        }

        const resources = response.data.content.resources;
        const pagesArray = resources.map((res: string | ChapterResource) =>
          typeof res === 'string' ? res : res.path,
        );

        setMediaType(response.data.content.type);
        setPages(pagesArray);
        setOriginalPath(response.data.content.originalPath);

        const anchor = response.data.reading?.anchor;

        if (anchor?.kind === 'cfi') {
          setLastCfi(anchor.cfi);
          setLastPageRead(undefined);
          setCurrentPage(0);
        } else if (anchor?.kind === 'page') {
          setLastCfi(undefined);
          setLastPageRead(anchor.page);
          setCurrentPage(anchor.page);
        } else {
          setLastCfi(undefined);
          setLastPageRead(undefined);
          setCurrentPage(0);
        }
      } catch (err) {
        setError(String(err));
      } finally {
        setIsLoading(false);
      }
    };

    fetchChapter();
  }, [serieName, chapterId, setError, chapter]);

  return useMemo(
    () =>
      ({
        id: chapter?.id,
        serieId: serieId,
        serieName,
        chapterName: chapter?.name,
        name: chapter?.name,
        isDownloaded: chapter?.isDownloaded ?? 'not_downloaded',
        isLoading,
        setIsLoading,
        type: mediaType,
        originalPath,
        lastCfi,
        lastPageRead,
        pages,
        quantityPages: pages.length,
        currentPage,
        setCurrentPage,
      }) as ChapterView,
    [
      chapter?.id,
      serieName,
      chapter?.name,
      chapter?.isDownloaded,
      isLoading,
      mediaType,
      originalPath,
      lastCfi,
      lastPageRead,
      pages,
      currentPage,
    ],
  );
}
