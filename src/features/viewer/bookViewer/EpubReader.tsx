import { useEffect, useState } from 'react';
import { List } from 'lucide-react';

import useSettingsStore from '../../../shared/store/useSettingsStore';
import useClickOutside from '../../../shared/hooks/useClickOutside';
import ViewerMenu from '../components/ViewerMenu/ViewerMenu';
import PageControl from '../components/PageControl/PageControl';
import EpubViewer from '../components/EpubViewer/EpubViewer';
import useEpubNavigation from '../hooks/useEpubNavigation';
import { epubUrl } from '../utils/viewer-utils';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import ReaderIndex from './ReaderIndex';
import UnsupportedFile from './UnsupportedFile';
import styles from './BookViewer.module.scss';
import { useAutoSave } from '../hooks/useSave';

export default function EpubReader({ chapter }: { chapter: ChapterView }) {
  const { settings } = useSettingsStore();
  const epubSettings = settings.viewer.epub;

  const [scale, setScale] = useState<number>(1.2);

  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const indexRef = useClickOutside<HTMLDivElement>(() => setIsIndexOpen(false));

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
  } = useEpubNavigation({ chapter });

  const url = epubUrl(chapter);

  const { scheduleSave, flush } = useAutoSave({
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
                lastCfi={chapter.lastCfi}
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

        {isIndexOpen && (
          <ReaderIndex
            toc={toc}
            onSelectItem={() => {}}
            onClose={() => setIsIndexOpen(false)}
            indexRef={indexRef}
          />
        )}
      </div>
    </article>
  );
}
