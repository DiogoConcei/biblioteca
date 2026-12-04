import { useState, useRef, useCallback } from 'react';

import useSettingsStore from '@/shared/store/useSettingsStore';
import { PdfViewerRef } from '@/shared/types/components.interfaces';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import { TocItem } from '../types/epub-types';

export default function usePdfNavigation({ chapter }: { chapter: ChapterView }) {
  const readingMode = useSettingsStore((state) => state.settings.viewer.readingMode);
  const step = readingMode === 'double' ? 2 : 1;

  const [currentPage, setCurrentPage] = useState<number>(chapter.currentPage);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [toc, setToc] = useState<TocItem[]>([]);
  const pdfRef = useRef<PdfViewerRef>(null);

  const handleNextPage = (): void => {
    if (currentPage + step < totalPages) {
      setCurrentPage((p) => p + step);
    } else if (currentPage < totalPages - 1) {
      setCurrentPage(totalPages - 1);
    }
  };

  const handlePrevPage = (): void => {
    if (currentPage - step >= 0) {
      setCurrentPage((p) => p - step);
    } else if (currentPage > 0) {
      setCurrentPage(0);
    }
  };

  const handleGoToPage = (page: number): void => {
    setCurrentPage(page);
  };

  const goToDestination = (item: TocItem): void => {
    if (pdfRef.current && item.dest) void pdfRef.current.goToDestination(item.dest);
  };

  // Estabilizado: o PdfViewer usa esta função nas dependências de um useEffect
  const handlePdfLoaded = useCallback(
    (_pdf: unknown, total: number, outline: TocItem[]) => {
      setTotalPages(total);
      setToc(outline);
    },
    [],
  );

  return {
    handleNextPage,
    handlePrevPage,
    handleGoToPage,
    handlePdfLoaded,
    goToDestination,
    setCurrentPage,
    pdfRef,
    currentPage,
    totalPages,
    toc,
  };
}
