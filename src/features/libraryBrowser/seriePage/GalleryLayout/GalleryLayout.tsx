import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Play,
  Plus,
  Search,
} from 'lucide-react';

import { progressPercent } from '../../constants/list-layout';
import { FILTERS } from '../../constants/chapterConstants';

import useImage from '@/shared/hooks/useImage';
import useAction from '@/shared/hooks/useAction';
import useChapterList from '../../hooks/useChapterList';
import useSerieStore, { StoreSerie } from '@/shared/store/useSerieStore';
import useDownload from '@/shared/hooks/useDownload';
import useCollection from '@/shared/hooks/useCollection';

import Rating from '@/shared/components/Rating/Rating';
import CollectionsView from '@/shared/components/CollectionsView/CollectionsView';
import DownloadButton from '@/shared/components/DonwloadButton/DownloadButton';

import styles from './GalleryLayout.module.scss';
import { ComicTieIn, TieIn } from '@shared/types/tieIn.interfaces';
import UploadPopUp from '../../components/UploadPopUp/UploadPopUp';

export default function GalleryLayout({ serie }: { serie: StoreSerie }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const chapters = useSerieStore((state) => state.chapters);

  const { ensureDownloaded, downloadIndividual } = useDownload();
  const { previewSrc: bgSrc, loadExistingImage } = useImage();
  const { openChapter, OpenLastChapter, favoriteSerie, markAsRead, openTieIn } =
    useAction();
  const { collections } = useCollection();
  const { list, filters, jump, progress, pagination } = useChapterList(chapters);

  useEffect(() => {
    loadExistingImage(serie.backgroundImage ?? '');
  }, [serie.backgroundImage, loadExistingImage]);

  useEffect(() => {
    document
      .querySelector('[data-highlight="true"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [list.highlightedId]);

  const totalChapters = chapters.length;
  const readCount = chapters.filter((ch) => ch.isRead).length;
  const percent = progressPercent(readCount, totalChapters);
  const compiledTieIns =
    serie.childSeries.filter((tieIn: ComicTieIn) => tieIn.compiledComic === true) ?? [];

  return (
    <div className={styles.pageContainer}>
      {bgSrc ? (
        <div
          className={styles.backdropLayer}
          style={{ backgroundImage: `url('${bgSrc}')` }}
          aria-hidden="true"
        />
      ) : (
        <div className={styles.halftoneOverlay} aria-hidden="true" />
      )}

      <div className={styles.galleryWrapper}>
        <header className={styles.heroHeader}>
          <h1 className={styles.serieTitle}>{serie.name}</h1>

          <div className={styles.statusRow}>
            <div className={styles.progressSection}>
              <span className={styles.progressText}>
                {readCount} de {totalChapters} {totalChapters === 1 ? 'lida' : 'lidas'}
              </span>
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${percent}%` }} />
              </div>
              <span className={styles.progressPercent}>{percent}%</span>
            </div>

            <div className={styles.ratingBox} aria-label="Avaliação da série">
              <Rating serie={serie} />
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={`${styles.actionBtnHeader} ${styles.primaryPurple}`}
              onClick={(e) => {
                e.stopPropagation();
                OpenLastChapter(e, serie.id);
              }}
            >
              <Play size={16} fill="currentColor" />
              <span>Continuar lendo</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                favoriteSerie(serie.metadata.isFavorite);
              }}
              className={`${styles.actionBtnHeader} ${
                serie.metadata.isFavorite ? styles.activeFavorite : ''
              }`}
            >
              <Heart
                size={16}
                fill={serie.metadata.isFavorite ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              className={styles.actionBtnHeader}
              onClick={() => setIsOpen(true)}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Coleção</span>
            </button>

            <DownloadButton type="header" />
          </div>

          <div className={styles.filterToolbar}>
            <div className={styles.filterGroup}>
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.filterPill} ${
                    filters.filter === item.id ? styles.activeFilter : ''
                  }`}
                  aria-pressed={filters.filter === item.id}
                  onClick={() => filters.changeFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}

              <button
                type="button"
                className={styles.sortBtn}
                title={
                  filters.ascending ? 'Mais recentes primeiro' : 'Mais antigos primeiro'
                }
                onClick={filters.toggleOrder}
              >
                <ArrowUpDown size={17} strokeWidth={2.5} />
              </button>
            </div>

            <form className={styles.searchBox} onSubmit={jump.submitJump}>
              <Search size={17} className={styles.searchIcon} />
              <input
                type="text"
                inputMode="decimal"
                className={styles.searchInput}
                placeholder="Ir para a edição…"
                aria-label="Ir para a edição"
                aria-invalid={jump.jumpError}
                value={jump.jumpValue}
                onChange={(e) => {
                  jump.onJumpChange(e.target.value);
                }}
              />
            </form>
          </div>
        </header>

        <section className={styles.comicGrid}>
          {list.currentItems.map((edition) => (
            <article
              key={edition.id}
              className={`${styles.comicCard} ${edition.isRead ? styles.read : ''}`}
              data-highlight={edition.id === list.highlightedId}
              onClick={async (e) => {
                e.stopPropagation();
                if (await ensureDownloaded(edition)) openChapter(e, edition);
              }}
            >
              <div className={styles.coverContainer}>
                {(edition.isDownloaded === 'downloaded' ||
                  edition.isDownloaded === 'downloading') && (
                  <span
                    className={`${styles.downloadStatusBadge} ${
                      edition.isDownloaded === 'downloaded' ? styles.isDownloaded : ''
                    }`}
                    title={
                      edition.isDownloaded === 'downloaded'
                        ? 'Edição baixada'
                        : 'Baixando...'
                    }
                  >
                    {edition.isDownloaded === 'downloading' ? (
                      <Loader2 size={14} className={styles['animate-spin']} />
                    ) : (
                      <ArrowDown size={14} strokeWidth={3} />
                    )}
                  </span>
                )}

                {edition.isRead && <div className={styles.ribbon}>LIDO</div>}

                <img
                  className={styles.cover}
                  src={edition.coverImage}
                  alt={edition.name}
                  loading="lazy"
                />

                <div className={styles.hoverActions}>
                  <button
                    type="button"
                    className={`${styles.actionBtn} ${
                      edition.isDownloaded === 'downloaded' ? styles.activeDownload : ''
                    }`}
                    onClick={(e) => downloadIndividual(e, edition)}
                    title={
                      edition.isDownloaded === 'downloaded' ? 'Baixado' : 'Baixar edição'
                    }
                  >
                    {edition.isDownloaded === 'downloading' ? (
                      <Loader2 size={16} className={styles['animate-spin']} />
                    ) : edition.isDownloaded === 'downloaded' ? (
                      <Check size={16} strokeWidth={2.5} />
                    ) : (
                      <Download size={16} strokeWidth={2.5} />
                    )}
                  </button>

                  <button
                    type="button"
                    className={`${styles.actionBtn} ${
                      edition.isRead ? styles.activeRead : ''
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      markAsRead(e, edition);
                    }}
                    title={edition.isRead ? 'Marcar como não lido' : 'Marcar como lido'}
                  >
                    {edition.isRead ? (
                      <EyeOff size={16} strokeWidth={2.5} />
                    ) : (
                      <Eye size={16} strokeWidth={2.5} />
                    )}
                  </button>
                </div>
              </div>
              <p className={styles.title} title={edition.name}>
                {edition.name}
              </p>
            </article>
          ))}

          <div
            className={styles.addComicButton}
            onClick={() => setIsUploadOpen(true)}
            role="button"
            tabIndex={0}
          >
            <Plus size={28} strokeWidth={3} />
          </div>
        </section>

        {pagination.totalPages > 1 && (
          <nav className={styles.pagination} aria-label="Paginação">
            <button
              type="button"
              className={styles.pageBtn}
              onClick={() => pagination.handlePage(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              aria-label="Página anterior"
            >
              <ChevronLeft size={18} />
            </button>

            {pagination.pageNumbers.map((page) => (
              <button
                key={page}
                type="button"
                className={`${styles.pageBtn} ${page === pagination.currentPage ? styles.pageActive : ''}`}
                onClick={() => pagination.handlePage(page)}
                aria-current={page === pagination.currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              className={styles.pageBtn}
              onClick={() => pagination.handlePage(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              aria-label="Próxima página"
            >
              <ChevronRight size={18} />
            </button>
          </nav>
        )}

        {compiledTieIns.length > 0 && (
          <section className={styles.relatedSection}>
            <h2 className={styles.relatedSectionTitle}>Tie-ins</h2>

            <div className={styles.relatedGrid}>
              {compiledTieIns.map((tieIn: ComicTieIn) => (
                <article
                  key={tieIn.id}
                  className={styles.relatedCard}
                  onClick={() => openTieIn(tieIn)}
                >
                  <div className={styles.relatedCoverWrapper}>
                    <img
                      className={styles.relatedCover}
                      src={tieIn.coverImage}
                      alt={tieIn.serieName}
                      loading="lazy"
                    />
                  </div>

                  <div className={styles.relatedInfo}>
                    <p className={styles.relatedTitle} title={tieIn.serieName}>
                      {tieIn.serieName}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <UploadPopUp
          isOpen={isUploadOpen}
          setIsOpen={setIsUploadOpen}
          literatureForm="Quadrinho"
        />

        {isOpen && (
          <CollectionsView collections={collections} onClose={() => setIsOpen(false)} />
        )}
      </div>
    </div>
  );
}
