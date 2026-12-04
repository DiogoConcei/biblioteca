import { useRef, useState } from 'react';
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

  const handleNextPage = (): void => {
    if (epubRef.current) epubRef.current.nextPage();
  };

  const handlePrevPage = (): void => {
    if (epubRef.current) epubRef.current.prevPage();
  };

  const handleGoToPage = (page: number): void => {
    if (epubRef.current) epubRef.current.goToPage(page);
  };

  const handleTocLoaded = (tocData: TocItem[]): void => {
    setToc(tocData);
  };

  const goToLocation = (item: TocItem): void => {
    if (epubRef.current && item.href) epubRef.current.goToLocation(item.href);
  };

  return {
    handleNextPage,
    handlePrevPage,
    handleGoToPage,
    handleLocationChange,
    handleTocLoaded,
    goToLocation,
    epubRef,
    currentPage,
    currentChapterLabel,
    currentCfi,
    toc,
    readingPercent,
    totalPages,
  };
}
