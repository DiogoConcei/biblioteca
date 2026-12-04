import { useState, Ref } from 'react';
import { X, BookOpen, Hash } from 'lucide-react';

import { TocItem } from '../types/epub-types';
import styles from './BookViewer.module.scss';

interface ReaderIndexProps {
  toc: TocItem[];
  onSelectItem: (item: TocItem) => void;
  onClose: () => void;
  indexRef: Ref<HTMLDivElement>;
  // Só PDF: habilita a aba "Páginas"
  pages?: {
    total: number;
    current: number;
    onSelect: (page: number) => void;
  };
}

export default function ReaderIndex({
  toc,
  onSelectItem,
  onClose,
  indexRef,
  pages,
}: ReaderIndexProps) {
  const [indexTab, setIndexTab] = useState<'summary' | 'pages'>('summary');

  return (
    <div className={styles.indexOverlay}>
      <aside className={styles.indexMenu} ref={indexRef}>
        <header className={styles.indexHeader}>
          <div className={styles.tabs}>
            <button
              className={indexTab === 'summary' ? styles.active : ''}
              onClick={() => setIndexTab('summary')}
            >
              <BookOpen size={16} /> Sumário
            </button>
            {pages && (
              <button
                className={indexTab === 'pages' ? styles.active : ''}
                onClick={() => setIndexTab('pages')}
              >
                <Hash size={16} /> Páginas
              </button>
            )}
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X size={20} />
          </button>
        </header>

        <div className={styles.indexContent}>
          {indexTab === 'pages' && pages ? (
            <div className={styles.pdfGrid}>
              {Array.from({ length: pages.total }, (_, i) => (
                <button
                  key={i}
                  className={`${styles.pdfPageBtn} ${pages.current === i ? styles.current : ''}`}
                  onClick={() => {
                    pages.onSelect(i);
                    onClose();
                  }}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          ) : (
            <ul className={styles.indexList}>
              {toc.map((item, index) => (
                <li key={index}>
                  <button
                    className={styles.indexItem}
                    onClick={() => {
                      onSelectItem(item);
                      onClose();
                    }}
                  >
                    <span className={styles.label}>{item.label || item.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
