import { Book, BookChapter } from '../../../../../electron/types/book.interfaces';
import { CompiledBookItem } from '../../types/spotligth-interfaces';

import Rating from '@/shared/components/Rating/Rating';
import DownloadButton from '@/shared/components/DonwloadButton/DownloadButton';
import CollectionButton from '@/shared/components/CollectionButton/CollectionButton';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

import {
  buildCompiledBooks,
  getContinueChapter,
  getContinueLabel,
  getReadingProgress,
  getVisitedMarkers,
} from '../../utils/chapter-utils';

import useAction from '@/shared/hooks/useAction';
import useImage from '@/shared/hooks/useImage';
import useSerie from '@/shared/hooks/useSerie';
import useSerieStore from '@/shared/store/useSerieStore';

import { ChevronLeft, ChevronRight, LibraryBig } from 'lucide-react';

import styles from './SpotlightLayout.module.scss';

export default function SpotlightLayout() {
  const { book_name: rawSerieName } = useParams<{ book_name: string }>();
  const serie_name = decodeURIComponent(rawSerieName ?? '');
  useSerie(serie_name, 'Books');

  const serie = useSerieStore((state) => state.serie) as Book;
  const chapters = useSerieStore((state) => state.chapters) as BookChapter[];

  const { previewSrc, loadExistingImage, encodeImage } = useImage();
  const { OpenLastChapter } = useAction();

  const target = getContinueChapter(serie.readingData, chapters);
  const label = getContinueLabel(target);
  const { percent: progressPercent, stats } = getReadingProgress(target);
  const visitedMarkers = getVisitedMarkers(target);

  const carouselRef = useRef<HTMLDivElement>(null);
  const compiledBooks = useMemo(
    () => buildCompiledBooks(chapters, target?.id),
    [chapters, target?.id],
  );
  const currentIndex = compiledBooks.findIndex((b) => b.isCurrent);

  const handleScrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const offset = direction === 'left' ? -420 : 420;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  useEffect(() => {
    loadExistingImage(serie?.coverImage ?? '');
  }, [serie?.coverImage, loadExistingImage]);

  return (
    <main className={styles.bookPage}>
      <div
        className={styles.heroBackground}
        style={{
          backgroundImage: previewSrc ? `url('${previewSrc}')` : undefined,
        }}
      />

      <div className={styles.overlay} />

      <div className={styles.contentWrapper}>
        <section className={styles.bookHeader}>
          <figure className={styles.coverContainer}>
            <img
              src={previewSrc}
              alt={`Capa do livro ${serie.name}`}
              className={styles.coverImage}
            />
          </figure>

          <div className={styles.bookMetadata}>
            <div className={styles.titleSection}>
              {chapters.length > 1 && (
                <span className={styles.eyebrow}>
                  <LibraryBig /> · LIVRO {currentIndex + 1} DE {chapters.length}
                </span>
              )}
              <h1>{serie.name}</h1>
              <p className={styles.author}>{serie.author || 'Autor Desconhecido'}</p>
            </div>

            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span>STATUS</span>
                <p>{serie.metadata.status || 'Não iniciado'}</p>
              </div>
              <div className={styles.infoItem}>
                <span>IDIOMA</span>
                <p>{serie.language || 'Desconhecido'}</p>
              </div>
              <div className={styles.infoItem}>
                <span>GÊNERO</span>
                <p>{serie.genre || 'Literatura'}</p>
              </div>
            </div>

            <div className={styles.readingCard}>
              <div className={styles.readingHeader}>
                <span className={styles.readingLabel}>SUA LEITURA</span>
                <span className={styles.readingStats}>{stats}</span>
              </div>

              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progressPercent}%` }}
                />

                {visitedMarkers.map((marker, i) => (
                  <span
                    key={`${marker.percent}-${i}`}
                    className={styles.visitedMarker}
                    style={{ left: `${Math.min(98, Math.max(2, marker.percent))}%` }}
                    title={`Página visitada: ${marker.label}`}
                  />
                ))}

                {progressPercent > 0 && (
                  <span
                    className={styles.currentThumb}
                    style={{ left: `${progressPercent}%` }}
                    title={`Sua leitura: ${stats}`}
                  />
                )}
              </div>

              <div className={styles.progressLegend}>
                <span className={styles.legendItem}>
                  <i className={styles.dotSolid} />
                  Leitura · {progressPercent}%
                </span>
                {visitedMarkers.map((marker, i) => (
                  <span key={`${marker.percent}-${i}`} className={styles.legendItem}>
                    <i className={styles.dotHollow} />
                    Visitada · {marker.label}
                  </span>
                ))}
              </div>
            </div>

            <div className={styles.actionsContainer}>
              <button
                type="button"
                className={styles.readButton}
                onClick={(e) => OpenLastChapter(e, serie.id)}
              >
                {label}
              </button>

              <div className={styles.secondaryActions}>
                <div className={styles.iconActionWrapper} title="Adicionar à coleção">
                  <CollectionButton serie={serie} />
                </div>
                <div className={styles.iconActionWrapper} title="Baixar arquivo">
                  <DownloadButton />
                </div>
                <div className={styles.ratingWrapper}>
                  <Rating serie={serie} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {chapters.length > 0 && (
          <section className={styles.compilationSection}>
            <div className={styles.sectionTopRow}>
              <h3>Nesta série</h3>
              <div className={styles.carouselControls}>
                <button
                  type="button"
                  onClick={() => handleScrollCarousel('left')}
                  aria-label="Anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => handleScrollCarousel('right')}
                  aria-label="Próximo"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className={styles.compilationGrid} ref={carouselRef}>
              {compiledBooks.map((item) => (
                <article
                  key={item.id}
                  className={`${styles.compiledCard} ${
                    item.isCurrent ? styles.compiledCardActive : ''
                  }`}
                >
                  <div className={styles.compiledCover}>
                    {item.coverImage ? (
                      <img src={item.coverImage} alt={item.name} />
                    ) : (
                      <div className={styles.coverFallback}>
                        <span>{item.name}</span>
                      </div>
                    )}
                  </div>

                  {/* <div className={styles.compiledInfo}>
                    <h4>{item.name}</h4>

                    {typeof item.progress === 'number' && item.progress > 0 && (
                      <div className={styles.miniProgressBar}>
                        <div style={{ width: `${item.progress}%` }} />
                      </div>
                    )}

                    <span className={styles.compiledStatus}>
                      {item.progress && item.progress > 0
                        ? `${item.status} · ${item.progress}%`
                        : item.status}
                    </span>
                  </div> */}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
