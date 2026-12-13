import {
  ArrowDownUp,
  Upload,
  EyeOff,
  CircleCheck,
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Bookmark,
  Trash2,
  CheckCheck,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import ChapterMenu from '../ChapterMenu/ChapterMenu';
import ConfirmDialog from '@/shared/components/ConfirmDialog/ConfirmDialog';
import useChapterActions from '@/shared/hooks/useChapterActions';
import useDownload from '@/shared/hooks/useDownload';
import useAction from '@/shared/hooks/useAction';
import useSerieStore from '@/shared/store/useSerieStore';
import { LiteratureForm } from '@shared/types/literature.interfaces';
import UploadPopUp from '../UploadPopUp/UploadPopUp';
import styles from './ListChapterView.module.scss';
import DownloadButton from '@/shared/components/DonwloadButton/DownloadButton';
import ContinueButton from '../ContinueButton/ContinueButton';
import { Chapter } from '../../types/chapter.interfaces';
import { subtitleOf, formatChapterNumber } from '../../utils/chapter-utils';
import { PAGE_SIZE, FILTERS } from '../../constants/chapterConstants';
import useChapterList from '../../hooks/useChapterList';

export default function ListChapterView({
  literatureForm,
}: {
  literatureForm: LiteratureForm;
}) {
  const { downloadIndividual, ensureDownloaded } = useDownload();
  const { openChapter, markAsRead, OpenLastChapter, markReadUntil, markUnreadFrom } =
    useAction();

  const chapters = useSerieStore((s) => s.chapters);
  const { deleteChapter } = useChapterActions();
  const fetchSerie = useSerieStore((s) => s.fetchSerie);

  const [chapterToDelete, setChapterToDelete] = useState<Chapter | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const { list, filters, jump, progress, pagination } = useChapterList(chapters);

  const askDelete = (chapter: Chapter) => {
    setDeleteError(null);
    setChapterToDelete(chapter);
  };

  const closeDelete = () => {
    if (!isDeleting) setChapterToDelete(null);
  };

  const confirmDelete = async () => {
    if (!chapterToDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    const result = await deleteChapter(chapterToDelete);

    if (result.success) {
      await fetchSerie(chapterToDelete.serieName, literatureForm);
      setChapterToDelete(null);
      toast.success('Capítulo excluído com sucesso.');
    } else {
      const msg =
        result.error ?? 'Não foi possível excluir o capítulo. Tente novamente.';
      setDeleteError(msg);
      toast.error(msg);
    }

    setIsDeleting(false);
  };

  return (
    <section
      className={styles.control}
      style={{ '--page-size': PAGE_SIZE } as React.CSSProperties}
    >
      <div className={styles.header}>
        <h2>Capítulos</h2>

        <div className={styles.headerRight}>
          <DownloadButton />
          <ContinueButton onOpen={(e) => OpenLastChapter(e)} />
        </div>
      </div>
      {chapters.length > 0 && (
        <>
          <div className={styles.toolbar}>
            <div className={styles.filters} role="group" aria-label="Filtrar capítulos">
              {FILTERS.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  className={styles.filterChip}
                  aria-pressed={filters.filter === f.id}
                  onClick={() => filters.changeFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className={styles.toolbarRight}>
              <form className={styles.jump} onSubmit={jump.submitJump}>
                <input
                  className={styles.jumpInput}
                  type="text"
                  inputMode="decimal"
                  placeholder="Ir para o capítulo…"
                  aria-label="Ir para o capítulo"
                  aria-invalid={jump.jumpError}
                  value={jump.jumpValue}
                  onChange={(e) => {
                    jump.onJumpChange(e.target.value);
                  }}
                />
              </form>

              <button
                type="button"
                className={styles.toolButton}
                onClick={filters.toggleOrder}
                aria-label="Inverter a ordem dos capítulos"
                title={
                  filters.ascending
                    ? 'Mostrar os mais recentes primeiro'
                    : 'Mostrar os mais antigos primeiro'
                }
              >
                <ArrowDownUp size={18} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                className={styles.toolButton}
                onClick={() => setIsUploadOpen(true)}
                aria-label="Enviar capítulos"
                title="Enviar capítulos"
              >
                <Upload size={18} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className={styles.progressRow}>
            <span className={styles.progressLabel}>
              {progress.readCount} de {chapters.length} lidos
            </span>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${progress.percent}% lido`}
            >
              <div
                className={styles.progressFill}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        </>
      )}
      {chapters.length === 0 ? (
        <p className={styles.empty}>
          Nenhum capítulo ainda. Use o botão de envio para adicionar.
        </p>
      ) : list.visible.length === 0 ? (
        <p className={styles.empty}>Nenhum capítulo neste filtro.</p>
      ) : (
        <ul className={styles.chaptersList}>
          {list.currentItems.map((chapter) => {
            const isNext = chapter.id === list.nextId;
            const isNew = list.newIds.has(chapter.id) && !chapter.isRead;
            const subtitle = subtitleOf(chapter, isNew);
            const favoritePage = chapter.page?.favoritePage ?? 0;

            return (
              <li
                key={chapter.id}
                className={styles.row}
                data-read={chapter.isRead}
                data-next={isNext}
                data-highlight={chapter.id === list.highlightedId}
              >
                <button
                  type="button"
                  className={styles.main}
                  onClick={async (e) => {
                    if (await ensureDownloaded(chapter)) openChapter(e, chapter);
                  }}
                >
                  <span className={styles.number}>{formatChapterNumber(chapter)}</span>
                  <span className={styles.text}>
                    <span className={styles.title} title={chapter.name}>
                      {chapter.name}
                    </span>
                    {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
                  </span>

                  <span className={styles.badges}>
                    {isNext && <span className={styles.chip}>Continuar</span>}
                    {isNew && <span className={styles.chip}>Novo</span>}
                    {favoritePage > 0 && (
                      <span className={styles.chip}>
                        <Bookmark size={12} aria-hidden="true" /> pág. {favoritePage}
                      </span>
                    )}
                  </span>
                </button>

                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={(e) => markAsRead(e, chapter)}
                    aria-label={
                      chapter.isRead ? 'Marcar como não lido' : 'Marcar como lido'
                    }
                    aria-pressed={chapter.isRead}
                    title={chapter.isRead ? 'Marcar como não lido' : 'Marcar como lido'}
                  >
                    {chapter.isRead ? (
                      <CircleCheck
                        size={20}
                        strokeWidth={1.75}
                        className={styles.readIcon}
                      />
                    ) : (
                      <EyeOff size={20} strokeWidth={1.75} />
                    )}
                  </button>

                  <button
                    type="button"
                    className={styles.iconButton}
                    data-downloaded={chapter.isDownloaded}
                    onClick={(e) => downloadIndividual(e, chapter)}
                    aria-label="Baixar capítulo"
                    title={chapter.isDownloaded === 'downloaded' ? 'Baixado' : 'Baixar'}
                  >
                    {chapter.isDownloaded == 'downloading' ? (
                      <LoaderCircle
                        size={20}
                        strokeWidth={1.75}
                        className={styles.spin}
                      />
                    ) : chapter.isDownloaded == 'downloaded' ? (
                      <CircleCheck
                        size={20}
                        strokeWidth={1.75}
                        className={styles.downloadedIcon}
                      />
                    ) : (
                      <ArrowDownToLine size={20} strokeWidth={1.75} />
                    )}
                  </button>

                  <ChapterMenu
                    label={`Mais ações do ${chapter.name}`}
                    items={[
                      {
                        label: 'Marcar como lido até aqui',
                        icon: <CheckCheck size={18} strokeWidth={1.5} />,
                        onSelect: () => markReadUntil(chapter),
                      },
                      {
                        label: 'Marcar como não lido daqui em diante',
                        icon: <EyeOff size={18} strokeWidth={1.5} />,
                        onSelect: () => markUnreadFrom(chapter),
                      },
                      {
                        label:
                          chapter.isDownloaded === 'downloaded'
                            ? 'Remover download'
                            : 'Baixar',
                        icon: <ArrowDownToLine size={18} strokeWidth={1.5} />,
                        onSelect: () =>
                          downloadIndividual(
                            new MouseEvent('click') as unknown as React.MouseEvent,
                            chapter,
                          ),
                      },
                      {
                        label: 'Excluir capítulo',
                        icon: <Trash2 size={18} strokeWidth={1.5} />,
                        danger: true,
                        onSelect: () => askDelete(chapter),
                      },
                    ]}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pagination.totalPages > 1 ? (
        <nav className={styles.pagination} aria-label="Paginação">
          <button
            type="button"
            className={styles.arrow}
            onClick={() => pagination.handlePage(pagination.currentPage - 1)}
            disabled={pagination.currentPage === 1}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </button>

          {pagination.pageNumbers.map((pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              className={`${styles.page} ${pageNumber === pagination.currentPage ? styles.pageActive : ''}`}
              onClick={() => pagination.handlePage(pageNumber)}
              aria-current={pageNumber === pagination.currentPage ? 'page' : undefined}
            >
              {pageNumber}
            </button>
          ))}

          <button
            type="button"
            className={styles.arrow}
            onClick={() => pagination.handlePage(pagination.currentPage + 1)}
            disabled={pagination.currentPage === pagination.totalPages}
            aria-label="Próxima página"
          >
            <ChevronRight />
          </button>
        </nav>
      ) : (
        <div className={styles.paginationSpacer} aria-hidden="true" />
      )}
      {isUploadOpen && (
        <UploadPopUp
          isOpen={isUploadOpen}
          setIsOpen={setIsUploadOpen}
          literatureForm={literatureForm}
        />
      )}
      <ConfirmDialog
        open={chapterToDelete !== null}
        title={`Excluir ${chapterToDelete?.name ?? 'capítulo'}?`}
        description="O capítulo será removido da biblioteca. Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        busy={isDeleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      />
    </section>
  );
}
