import {
  Play,
  Heart,
  Download,
  Check,
  Loader2,
  ArrowDown,
  EyeOff,
  Eye,
  Plus,
  Star,
  ArrowUpDown,
  Search,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { useState } from 'react';

import { Comic, ComicEdition } from '@shared/types/comic.interfaces';
import useSerieStore from '@/shared/store/useSerieStore';
import UploadPopUp from '../../components/UploadPopUp/UploadPopUp';
import useAction from '@/shared/hooks/useAction';
import useSerie from '@/shared/hooks/useSerie';
import styles from './GalleryLayout.module.scss';

type FilterTab = 'all' | 'unread' | 'read' | 'downloaded';

export default function GalleryLayout() {
  const { comic_name: rawSerieName } = useParams<{ comic_name: string }>();
  const serie_name = decodeURIComponent(rawSerieName ?? '');
  useSerie(serie_name, 'Quadrinho');

  const serie = useSerieStore((state) => state.serie) as Comic;
  const chapters = useSerieStore((state) => state.chapters) as ComicEdition[];
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { openChapter, openTieIn } = useAction();

  const handleContinueReading = (e: React.MouseEvent) => {
    if (!chapters.length) return;
    const targetId =
      serie?.readingData?.lastOpenedChapterId || serie?.readingData?.lastChapterId;

    const targetChapter =
      chapters.find((ch) => ch.id === targetId) ||
      chapters.find((ch) => !ch.isRead) ||
      chapters[0];

    if (targetChapter) {
      openChapter(e, targetChapter);
    }
  };

  const compiledTieIns =
    serie?.childSeries?.filter((tieIn) => tieIn.compiledComic === true) ?? [];
  const currentRating = serie?.metadata?.rating ?? 0;

  const totalChapters = chapters.length;
  const readCount = chapters.filter((ch) => ch.isRead).length;
  const progressPercent =
    totalChapters > 0 ? Math.round((readCount / totalChapters) * 100) : 0;

  const filterOptions: { key: FilterTab; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'unread', label: 'Não lidos' },
    { key: 'read', label: 'Lidos' },
    { key: 'downloaded', label: 'Baixados' },
  ];

  return (
    <div className={styles.pageContainer}>
      {/* --- Fundo: se houver backgroundImage, exibe ela; senão, exibe os pontilhados --- */}
      {serie?.backgroundImage ? (
        <div
          className={styles.backdropLayer}
          style={{ backgroundImage: `url('${serie.backgroundImage}')` }}
          aria-hidden="true"
        />
      ) : (
        <div className={styles.halftoneOverlay} aria-hidden="true" />
      )}{' '}
      <div className={styles.galleryWrapper}>
        {/* --- Cabeçalho da Série --- */}
        <header className={styles.heroHeader}>
          <h1 className={styles.serieTitle}>{serie.name || serie_name}</h1>

          {/* Linha 1: Barra de Progresso expandida + Rating separados com folga */}
          <div className={styles.statusRow}>
            <div className={styles.progressSection}>
              <span className={styles.progressText}>
                {readCount} de {totalChapters} {totalChapters === 1 ? 'lida' : 'lidas'}
              </span>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className={styles.progressPercent}>{progressPercent}%</span>
            </div>

            <div className={styles.ratingBox} aria-label="Avaliação da série">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`${styles.starBtn} ${
                    star <= currentRating ? styles.starFilled : ''
                  }`}
                  title={`Avaliar com ${star} ${star === 1 ? 'estrela' : 'estrelas'}`}
                >
                  <Star
                    size={17}
                    fill={star <= currentRating ? 'currentColor' : 'none'}
                    strokeWidth={2.2}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Linha 2: Botões Principais de Ação */}
          <div className={styles.headerActions}>
            <button
              type="button"
              className={`${styles.actionBtnHeader} ${styles.primaryPurple}`}
              onClick={handleContinueReading}
            >
              <Play size={16} fill="currentColor" />
              <span>Continuar lendo</span>
            </button>

            <button
              type="button"
              className={`${styles.actionBtnHeader} ${
                serie?.metadata?.isFavorite ? styles.activeFavorite : ''
              }`}
            >
              <Heart
                size={16}
                fill={serie?.metadata?.isFavorite ? 'currentColor' : 'none'}
              />
              <span>Favoritar</span>
            </button>

            <button type="button" className={styles.actionBtnHeader}>
              <Plus size={16} strokeWidth={2.5} />
              <span>Coleção</span>
            </button>

            <button type="button" className={styles.actionBtnHeader}>
              <Download size={16} strokeWidth={2.5} />
              <span>Baixar todas</span>
            </button>
          </div>

          {/* Linha 3: Filtros + Sort à esquerda | Busca no canto direito */}
          <div className={styles.filterToolbar}>
            <div className={styles.filterGroup}>
              {filterOptions.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`${styles.filterPill} ${
                    activeFilter === item.key ? styles.activeFilter : ''
                  }`}
                  onClick={() => setActiveFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}

              <button
                type="button"
                className={styles.sortBtn}
                title="Ordenar edições"
                onClick={() => {
                  // Sua lógica de sort aqui
                }}
              >
                <ArrowUpDown size={17} strokeWidth={2.5} />
              </button>
            </div>

            <div className={styles.searchBox}>
              <Search size={17} className={styles.searchIcon} />
              <input
                type="text"
                className={styles.searchInput}
                placeholder="Buscar edição pelo nome..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {/* --- Grade da Série Principal + Botão de Adicionar --- */}
        <section className={styles.comicGrid}>
          {chapters.map((edition, idx) => (
            <article
              key={edition.id ?? idx}
              className={`${styles.comicCard} ${edition.isRead ? styles.read : ''}`}
              onClick={(e) => openChapter(e, edition)}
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
                    onClick={(e) => {
                      e.stopPropagation();
                      // Ação de download
                    }}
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
                      // Ação de marcar como lido/não lido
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

          {/* Botão de Upload no final da série principal */}
          <div
            className={styles.addComicButton}
            onClick={() => setIsOpen(true)}
            role="button"
            tabIndex={0}
          >
            <Plus size={28} strokeWidth={3} />
          </div>
        </section>

        {/* --- Seção Separada de Séries Relacionadas / Tie-ins --- */}
        {compiledTieIns.length > 0 && (
          <section className={styles.relatedSection}>
            <h2 className={styles.relatedSectionTitle}>Tie-ins</h2>

            <div className={styles.relatedGrid}>
              {compiledTieIns.map((tieIn) => (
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

        <UploadPopUp isOpen={isOpen} setIsOpen={setIsOpen} literatureForm="Quadrinho" />
      </div>
    </div>
  );
}
