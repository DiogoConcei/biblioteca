import { useEffect, useState, useCallback } from 'react';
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

export default function EpubReader({ chapter }: { chapter: ChapterView }) {
  const { settings } = useSettingsStore();
  const epubSettings = settings.viewer.epub;

  // O EPUB não usa zoom; fica aqui só porque o ViewerMenu recebe scale/setScale
  const [scale, setScale] = useState<number>(1.2);

  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const indexRef = useClickOutside<HTMLDivElement>(() => setIsIndexOpen(false));

  const {
    epubRef,
    handleNextPage,
    handlePrevPage,
    handleGoToPage,
    handleLocationChange,
    handleTocLoaded,
    goToLocation,
    currentPage,
    currentChapterLabel,
    currentCfi,
    toc,
    readingPercent,
    totalPages,
  } = useEpubNavigation({ chapter });

  const url = epubUrl(chapter);

  // TODO: substituir pelo hook de save automático
  const saveReadingProgress = useCallback(async () => {
    if (!chapter.id || !chapter.serieName) return;

    await window.electronAPI.chapters.saveLastRead(
      chapter.serieName,
      chapter.id,
      currentPage,
      totalPages,
      currentCfi || undefined,
    );
  }, [chapter, currentPage, totalPages, currentCfi, chapter.id, chapter.serieName]);

  // Salva ao mudar de página ou CFI (com debounce)
  useEffect(() => {
    const timer = setTimeout(saveReadingProgress, 2000);
    return () => clearTimeout(timer);
  }, [currentPage, currentCfi, saveReadingProgress]);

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
          goToPage={handleGoToPage}
          percent={readingPercent ?? undefined}
          chapterLabel={currentChapterLabel ?? undefined}
        />

        {isIndexOpen && (
          <ReaderIndex
            toc={toc}
            onSelectItem={goToLocation}
            onClose={() => setIsIndexOpen(false)}
            indexRef={indexRef}
          />
        )}
      </div>
    </article>
  );
}
