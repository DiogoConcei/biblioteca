import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';

import styles from './PageControl.module.scss';
import { PageControlProps } from '@/shared/types/components.interfaces';
import useSettingsStore from '@/shared/store/useSettingsStore';

export default function PageControl({
  currentPage,
  TamPages,
  nextPage,
  prevPage,
  goToPage,
  percent,
}: PageControlProps) {
  const readingMode = useSettingsStore((state) => state.settings.viewer.readingMode);
  const step = readingMode === 'double' ? 2 : 1;
  const isEpub = percent !== undefined;

  const progress = useMemo(() => {
    if (isEpub) {
      return percent >= 0 ? Math.min(Math.max(percent / 100, 0), 1) : 0;
    }
    if (TamPages <= 1) return 0;
    return Math.min(Math.max(currentPage / (TamPages - 1), 0), 1);
  }, [isEpub, percent, currentPage, TamPages]);

  return (
    <div
      className={styles.secondInfo}
      style={{ '--progress': `${progress}` } as React.CSSProperties}
    >
      <button
        type="button"
        className={styles.navBtn}
        onClick={prevPage}
        aria-label="Página anterior"
      >
        <ChevronLeft size={18} />
      </button>

      <div className={styles.pageProgress}>
        <span className={styles.counter}>
          {isEpub
            ? percent >= 0
              ? `${Math.round(percent)}%`
              : '...'
            : readingMode === 'double'
              ? `${currentPage + 1}-${Math.min(currentPage + 2, TamPages)}`
              : currentPage + 1}
        </span>

        <input
          type="range"
          min={0}
          max={Math.max(TamPages - 1, 0)}
          step={step}
          value={currentPage}
          disabled={TamPages <= 1}
          onChange={(e) => {
            const newPage = Number(e.target.value);
            if (newPage !== currentPage && goToPage) {
              goToPage(newPage);
            }
          }}
          className={styles.rangeSlider}
        />

        {TamPages > 0 && <span className={styles.total}>{TamPages}</span>}
      </div>

      <button
        type="button"
        className={styles.navBtn}
        onClick={nextPage}
        aria-label="Próxima página"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
