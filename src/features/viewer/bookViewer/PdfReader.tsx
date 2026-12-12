import { useEffect, useMemo, useRef, useState } from 'react';
import { List } from 'lucide-react';

import useSettingsStore from '../../../shared/store/useSettingsStore';
import useClickOutside from '../../../shared/hooks/useClickOutside';
import ViewerMenu from '../components/ViewerMenu/ViewerMenu';
import PageControl from '../components/PageControl/PageControl';
import PdfViewer from '../components/PdfViewer/PdfViewer';
import usePdfNavigation from '../hooks/usePdfNavigation';
import useKeyboardNavigation from '@/shared/hooks/useKeyboardNavigation';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import ReaderIndex from './ReaderIndex';
import UnsupportedFile from './UnsupportedFile';
import styles from './BookViewer.module.scss';
import { Locator } from '@shared/types/serie-model.interfaces';
import { useAutoSave } from '../hooks/useSave';
import { toPdfLocator } from '../utils/viewer-utils';
import { useLocation } from 'react-router-dom';

export default function PdfReader({ chapter }: { chapter: ChapterView }) {
  const { settings } = useSettingsStore();

  const [scale, setScale] = useState<number>(1.2);

  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const indexRef = useClickOutside<HTMLDivElement>(() => setIsIndexOpen(false));

  const { state } = useLocation();
  const startChapter = useMemo(
    () => (state?.fromStart ? { ...chapter, currentPage: 0 } : chapter),
    [chapter, state?.fromStart],
  );

  const {
    pdfRef,
    handleNextPage,
    handlePrevPage,
    handleGoToPage,
    handlePdfLoaded,
    goToDestination,
    setCurrentPage,
    currentPage,
    totalPages,
    toc,
  } = usePdfNavigation({ chapter: startChapter });

  useKeyboardNavigation({
    onNext: handleNextPage,
    onPrev: handlePrevPage,
    enabled: !isIndexOpen,
  });

  const { scheduleSave } = useAutoSave({
    serieId: chapter.serieId,
    chapterId: chapter.id,
    enabled: true,
  });

  const initialPageRef = useRef<number | null>(null);

  useEffect(() => {
    if (totalPages <= 0) return;

    if (initialPageRef.current === null) {
      initialPageRef.current = currentPage;
      return;
    }

    scheduleSave(toPdfLocator(currentPage, totalPages));
  }, [currentPage, totalPages, scheduleSave]);

  return (
    <article className={styles.bookViewer}>
      <ViewerMenu chapter={chapter} scale={scale} setScale={setScale} />

      <section className={styles.viewport}>
        <div className={styles.renderContainer}>
          {chapter.originalPath ? (
            <PdfViewer
              ref={pdfRef}
              path={chapter.originalPath}
              currentPage={currentPage}
              scale={scale}
              readingMode={settings.viewer.readingMode}
              onPdfLoaded={handlePdfLoaded}
              onPageChange={setCurrentPage}
            />
          ) : (
            <UnsupportedFile />
          )}
        </div>
      </section>

      <div className={styles.controls}>
        <div className={styles.leftGroup}>
          <button
            className={`${styles.indexToggle} ${isIndexOpen ? styles.active : ''}`}
            onClick={() => setIsIndexOpen(!isIndexOpen)}
          >
            <List size={20} />
          </button>
          <div className={styles.chapterInfo} />
        </div>

        <PageControl
          currentPage={currentPage}
          TamPages={totalPages}
          nextPage={handleNextPage}
          prevPage={handlePrevPage}
          goToPage={handleGoToPage}
        />

        {isIndexOpen && (
          <ReaderIndex
            toc={toc}
            onSelectItem={goToDestination}
            onClose={() => setIsIndexOpen(false)}
            indexRef={indexRef}
            pages={{
              total: totalPages,
              current: currentPage,
              onSelect: handleGoToPage,
            }}
          />
        )}
      </div>
    </article>
  );
}
