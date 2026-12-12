import { LiteratureChapter } from '../../../../electron/types/electron-auxiliar.interfaces';
import { Filter } from '../types/chapter.interfaces';
import { FILTERS, PAGE_SIZE } from '../constants/chapterConstants';
import { useState, useEffect, useMemo, useRef } from 'react';
import { readPercent, getNewChapterIds } from '../utils/chapter-utils';
import usePagination from '@/shared/hooks/usePagination';

export default function useChapterList(
  chapters: LiteratureChapter[],
  pageSize = PAGE_SIZE,
) {
  const jumpedToNext = useRef(false);
  const [ascending, setAscending] = useState(true);
  const [highlightedId, setHighlightedId] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [jumpValue, setJumpValue] = useState('');
  const [jumpError, setJumpError] = useState(false);
  const [pendingJump, setPendingJump] = useState<number | null>(null);

  const readCount = useMemo(() => chapters.filter((c) => c.isRead).length, [chapters]);

  const percent = readPercent(readCount, chapters.length);

  const newIds = useMemo(() => getNewChapterIds(chapters), [chapters]);

  const nextId = useMemo<number | undefined>(
    () => [...chapters].sort((a, b) => a.order - b.order).find((c) => !c.isRead)?.id,
    [chapters],
  );

  const sorted = useMemo<LiteratureChapter[]>(
    () =>
      [...chapters].sort((a, b) => (ascending ? a.order - b.order : b.order - a.order)),
    [chapters, ascending],
  );

  const visible = useMemo<LiteratureChapter[]>(() => {
    const test = FILTERS.find((f) => f.id === filter)?.test ?? (() => true);
    return sorted.filter(test);
  }, [sorted, filter]);

  const { handlePage, pageNumbers, totalPages, currentItems, currentPage } =
    usePagination(visible, pageSize);

  useEffect(() => {
    if (jumpedToNext.current || visible.length === 0) return;
    jumpedToNext.current = true;

    const index = visible.findIndex((c) => c.id === nextId);
    if (index >= 0) handlePage(Math.floor(index / pageSize) + 1);
  }, [visible, nextId, handlePage]);

  useEffect(() => {
    if (pendingJump === null || filter !== 'all') return;

    const index = visible.findIndex((c) => c.chapterNumber?.value === pendingJump);
    if (index >= 0) {
      handlePage(Math.floor(index / PAGE_SIZE) + 1);
      setHighlightedId(visible[index].id);
    } else {
      setJumpError(true);
    }

    setPendingJump(null);
  }, [pendingJump, filter, visible, handlePage, pageSize]);

  useEffect(() => {
    if (highlightedId === null) return;
    const timer = setTimeout(() => setHighlightedId(null), 2000);
    return () => clearTimeout(timer);
  }, [highlightedId, pageSize]);

  const toggleOrder = (): void => {
    setAscending((prev) => !prev);
    handlePage(1);
  };

  const changeFilter = (next: Filter): void => {
    setFilter(next);
    handlePage(1);
  };

  const submitJump = (e: React.FormEvent): void => {
    e.preventDefault();
    const value = Number(jumpValue.trim().replace(',', '.'));

    if (jumpValue.trim() === '' || Number.isNaN(value)) {
      setJumpError(true);
      return;
    }

    setJumpError(false);
    setHighlightedId(null);
    setFilter('all');
    setPendingJump(value);
  };

  const onJumpChange = (value: string): void => {
    setJumpValue(value);
    setJumpError(false);
  };

  return {
    list: { visible, currentItems, nextId, newIds, highlightedId },
    filters: { filter, changeFilter, ascending, toggleOrder },
    jump: { jumpValue, jumpError, onJumpChange, submitJump },
    progress: { readCount, percent },
    pagination: { currentPage, totalPages, pageNumbers, handlePage },
  };
}
