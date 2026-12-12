import { Book, BookChapter } from '@shared/types/book.interfaces';
import { AnnotationItem } from '../../types/spotligth-interfaces';

import Rating from '@/shared/components/Rating/Rating';
import QuicklyCollections from '../../components/QuicklyCollections/QuicklyCollections';
import Favorite from '@/shared/components/FavoriteButton/Favorite';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

import {
  buildCompiledBooks,
  getContinueChapter,
  getContinueLabel,
  getFileExtension,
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

  const { previewSrc, loadExistingImage } = useImage();
  const { openChapter } = useAction();

  const [selectedId, setSelectedId] = useState<number>();
  const target =
    chapters.find((c) => c.id === selectedId) ??
    getContinueChapter(serie.readingData, chapters);
  const label = getContinueLabel(target);
  const coverSrc = target?.coverImage || previewSrc;

  const { percent: progressPercent, stats } = getReadingProgress(target);
  const visitedMarkers = getVisitedMarkers(target);

  const carouselRef = useRef<HTMLDivElement>(null);
  const compiledBooks = useMemo(
    () => buildCompiledBooks(chapters, target?.id),
    [chapters, target?.id],
  );

  const currentIndex = compiledBooks.findIndex((b) => b.isCurrent);
  const otherBooks = compiledBooks.filter((b) => !b.isCurrent);

  const goToChapter = (step: -1 | 1) => {
    const next = compiledBooks[currentIndex + step];
    if (next) setSelectedId(next.id);
  };

  useEffect(() => {
    const el = carouselRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const card = el?.children[Math.max(0, currentIndex - 1)] as HTMLElement | undefined;
    if (!el || !first || !card) return;

    el.scrollTo({ left: card.offsetLeft - first.offsetLeft, behavior: 'smooth' });
  }, [currentIndex]);

  const annotations: AnnotationItem[] =
    serie.comments?.length > 0
      ? serie.comments.map((comment, index) => ({
          id: index,
          page: 1,
          type: 'note',
          content: comment,
        }))
      : [];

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
              src={coverSrc}
              alt={`Capa do livro ${serie.name}`}
              className={styles.coverImage}
            />
          </figure>

          <div className={styles.bookMetadata}>
            <div className={styles.titleSection}>
              {chapters.length > 1 && (
                <span className={styles.eyebrow}>
                  <LibraryBig size={14} /> · LIVRO {currentIndex + 1} DE {chapters.length}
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
                onClick={(e) => target && openChapter(e, target)}
              >
                {label}
              </button>

              {progressPercent > 0 && (
                <button
                  type="button"
                  className={styles.startOverButton}
                  onClick={(e) => target && openChapter(e, target, 0)}
                >
                  Ler do início
                </button>
              )}

              <div className={styles.secondaryActions}>
                <div className={styles.iconActionWrapper} title="Adicionar à coleção">
                  <QuicklyCollections serie={serie} />
                </div>
                <div className={styles.iconActionWrapper} title="Favoritar série">
                  <Favorite isFavorite={serie.metadata.isFavorite} />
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
                  onClick={() => {
                    goToChapter(-1);
                  }}
                  aria-label="Anterior"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    goToChapter(+1);
                  }}
                  aria-label="Próximo"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className={styles.compilationGrid} ref={carouselRef}>
              {otherBooks.map((item) => (
                <article
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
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

                  <div className={styles.compiledInfo}>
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
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className={styles.bottomGrid}>
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h3>Arquivos do livro</h3>
            </div>

            <div className={styles.filesList}>
              {chapters.map((chapter) => (
                <div key={chapter.id} className={styles.fileItem}>
                  <div className={styles.fileLeft}>
                    <span className={styles.formatBadge}>
                      {getFileExtension(chapter.name)}
                    </span>
                    <div className={styles.fileInfo}>
                      <h4>{chapter.name}</h4>
                      <span className={styles.fileDate}>
                        Adicionado em{' '}
                        {new Date(chapter.createdAt).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.openFileBtn}
                    onClick={(e) => openChapter(e, chapter)}
                  >
                    Abrir
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <h3>Anotações</h3>
              <span className={styles.annotationsSummary}>
                {annotations.length > 0
                  ? `${annotations.length} ${annotations.length === 1 ? 'anotação' : 'anotações'}`
                  : 'Nenhum destaque ou nota'}
              </span>
            </div>

            <div className={styles.annotationsList}>
              {annotations.length > 0 ? (
                annotations.map((note) => (
                  <div key={note.id} className={styles.annotationItem}>
                    <span
                      className={`${styles.annotationDot} ${
                        note.type === 'highlight' ? styles.dotGreen : styles.dotAmber
                      }`}
                    />
                    <span className={styles.annotationPage}>p.{note.page}</span>
                    <p className={styles.annotationText}>{note.content}</p>
                  </div>
                ))
              ) : (
                <div className={styles.emptyAnnotations}>
                  Suas notas, destaques e marcadores de página aparecerão aqui.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
