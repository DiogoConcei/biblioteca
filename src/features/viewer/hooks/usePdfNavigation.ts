import {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
  useImperativeHandle,
} from 'react';

import useSettingsStore from '@/shared/store/useSettingsStore';
import { PdfViewerRef } from '@/shared/types/components.interfaces';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import { TocItem } from '../types/epub-types';
import { Locator } from '@shared/types/serie-model.interfaces';

import { ReaderAdapter, RelocatedCallback } from '../types/reader-types';
import { getAdapter } from '../utils/viewer-utils';

export default function usePdfNavigation({ chapter }: { chapter: ChapterView }) {
  const readingMode = useSettingsStore((state) => state.settings.viewer.readingMode);
  const step = readingMode === 'double' ? 2 : 1;

  const [currentPage, setCurrentPage] = useState<number>(chapter.currentPage);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const adapterRef = useRef<ReaderAdapter>(null);
  const listenerRef = useRef<RelocatedCallback | null>(null);

  const pdfRef = useRef<PdfViewerRef>(null);

  const handleGoToPage = useCallback((page: number): void => {
    setCurrentPage(page);
  }, []);

  const handleNextPage = useCallback((): void => {
    setCurrentPage((p) => {
      if (p + step < totalPages) {
        return p + step;
      } else if (p < totalPages - 1) {
        return totalPages - 1;
      }

      return p;
    });
  }, [step, totalPages]);

  const handlePrevPage = useCallback((): void => {
    setCurrentPage((p) => {
      if (p - step >= 0) {
        return p - step;
      } else if (p > 0) {
        return 0;
      }

      return p;
    });
  }, [step]);

  const goTo = useCallback(
    (l: Locator) => {
      if (l.kind === 'page') {
        handleGoToPage(l.page);
        return;
      }
    },
    [handleGoToPage],
  );

  const goToDestination = (item: TocItem): void => {
    if (pdfRef.current && item.dest) void pdfRef.current.goToDestination(item.dest);
  };

  const handlePdfLoaded = useCallback(
    (_pdf: unknown, total: number, outline: TocItem[]) => {
      setTotalPages(total);
      setToc(outline);
      setIsLoaded(true);
    },
    [],
  );

  const adapter = useMemo(
    () => getAdapter({ next: handleNextPage, prev: handlePrevPage, goTo, listenerRef }),
    [handleNextPage, handlePrevPage, goTo],
  );

  useImperativeHandle(adapterRef, () => adapter, [adapter]);
  useEffect(() => {
    if (!isLoaded) return;
    listenerRef.current?.({
      kind: 'page',
      page: currentPage,
      percent: (currentPage + 1) / totalPages,
    });
  }, [currentPage, totalPages, isLoaded]);

  return {
    handleNextPage,
    handlePrevPage,
    handleGoToPage,
    handlePdfLoaded,
    goToDestination,
    setCurrentPage,
    goTo,
    isLoaded,
    adapterRef,
    pdfRef,
    currentPage,
    totalPages,
    toc,
  };
}
