import { useEffect, useState, useMemo } from 'react';
import { List } from 'lucide-react';

import useSettingsStore from '../../../shared/store/useSettingsStore';
import useClickOutside from '../../../shared/hooks/useClickOutside';
import ViewerMenu from '../components/ViewerMenu/ViewerMenu';
import PageControl from '../components/PageControl/PageControl';
import EpubViewer from '../components/EpubViewer/EpubViewer';
import useEpubNavigation from '../hooks/useEpubNavigation';

import { useLocation } from 'react-router-dom';
import { epubUrl } from '../utils/viewer-utils';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import ReaderIndex from './ReaderIndex';
import UnsupportedFile from './UnsupportedFile';
import styles from './BookViewer.module.scss';
import { useAutoSave } from '../hooks/useSave';
import { TocItem } from '../types/epub-types';

export default function EpubReader({ chapter }: { chapter: ChapterView }) {
  const { settings } = useSettingsStore();
  const epubSettings = settings.viewer.epub;

  const [scale, setScale] = useState<number>(1.2);

  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const indexRef = useClickOutside<HTMLDivElement>(() => setIsIndexOpen(false));

  const { state } = useLocation();

  const startChapter = useMemo(
    () => (state?.fromStart ? { ...chapter, lastCfi: undefined } : chapter),
    [chapter, state?.fromStart],
  );

  console.log('epub start', {
    fromStart: state?.fromStart,
    lastCfi: startChapter.lastCfi,
  });

  const {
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
  } = useEpubNavigation({ chapter: startChapter });

  const url = epubUrl(chapter);

  // No EpubReader.tsx, antes do return:
  const handleSelectTocItem = (item: TocItem) => {
    if (!item.href) return;
    // Se estendeu o goTo para aceitar href:
    epubRef.current?.goTo({ kind: 'href', href: item.href });

    // OU, se criou um método separado no adapter (ex: goToHref):
    // epubRef.current?.goToHref(item.href);
  };

  const { scheduleSave } = useAutoSave({
    serieId: chapter.serieId,
    chapterId: chapter.id,
    enabled: true,
  });

  useEffect(() => {
    epubRef.current?.onRelocated((locator) => {
      scheduleSave(locator);
    });
  }, [epubRef, scheduleSave]);

  return (
    <article className={styles.bookViewer}>
      <ViewerMenu chapter={chapter} scale={scale} setScale={setScale} />
      <section className={styles.viewport}>
        <div className={styles.renderContainer}>
          {url ? (
            <div
              className={`${styles.epubPaper} ${styles[`theme-${epubSettings.theme}`]}`}
            >
              <EpubViewer
                ref={epubRef}
                url={url}
                lastCfi={startChapter.lastCfi}
                settings={epubSettings}
                readingMode={settings.viewer.readingMode}
                onTocLoaded={handleTocLoaded}
                onLocationChange={handleLocationChange}
              />
            </div>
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
          <div className={styles.chapterInfo}>{currentChapterLabel}</div>
        </div>

        <PageControl
          currentPage={currentPage}
          TamPages={totalPages}
          nextPage={handleNextPage}
          prevPage={handlePrevPage}
          goToPage={() => {}}
          percent={readingPercent ?? undefined}
        />
      </div>
      {isIndexOpen && (
        <ReaderIndex
          toc={toc}
          onSelectItem={handleSelectTocItem}
          onClose={() => setIsIndexOpen(false)}
          indexRef={indexRef}
        />
      )}{' '}
    </article>
  );
}
