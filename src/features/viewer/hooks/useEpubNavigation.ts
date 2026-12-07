import { useCallback, useEffect, useRef, useState } from 'react';
import { TocItem } from '../types/epub-types';
import { EpubViewerRef } from '@/shared/types/components.interfaces';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';

export default function useEpubNavigation({ chapter }: { chapter: ChapterView }) {
  const epubRef = useRef<EpubViewerRef>(null);
  const [currentCfi, setCurrentCfi] = useState<string | null>(null);
  const [readingPercent, setReadingPercent] = useState<number | null>(null);
  const [currentChapterLabel, setCurrentChapterLabel] = useState<string | null>('');
  const [currentPage, setCurrentPage] = useState<number>(chapter.currentPage);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [toc, setToc] = useState<TocItem[]>([]);

  const handleLocationChange = (
    cfi: string,
    page: number,
    total: number,
    percent: number,
    chapterLabel: string,
  ): void => {
    setCurrentCfi(cfi);
    setCurrentPage(page);
    setTotalPages(total);
    setReadingPercent(percent);
    setCurrentChapterLabel(chapterLabel);
  };

  const handleNextPage = useCallback((): void => {
    if (epubRef.current) epubRef.current.next();
  }, []);

  const handlePrevPage = useCallback((): void => {
    if (epubRef.current) epubRef.current.prev();
  }, []);

  const handleTocLoaded = (tocData: TocItem[]): void => {
    setToc(tocData);
  };

  useEffect(() => {
    epubRef.current?.onRelocated((l) => console.log('relocated', l));
  }, []);

  return {
    handleNextPage,
    handlePrevPage,
    handleLocationChange,
    handleTocLoaded,
    epubRef,
    currentPage,
    currentChapterLabel,
    currentCfi,
    toc,
    readingPercent,
    totalPages,
  };
}
