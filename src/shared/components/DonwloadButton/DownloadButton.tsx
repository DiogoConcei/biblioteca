import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';

import useDownload from '@/shared/hooks/useDownload';
import useClickOutside from '@/shared/hooks/useClickOutside';
import useSerieStore from '@/shared/store/useSerieStore';
import styles from './DownloadButton.module.scss';

const BASE_OPTIONS = [1, 5, 10, 20, 25];

interface DownloadButtonProps {
  type?: 'header';
}

export default function DownloadButton({ type }: DownloadButtonProps) {
  const chapters = useSerieStore((state) => state.chapters);
  const { downloadMultipleChapters } = useDownload();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false), isOpen);

  const pending = useMemo(
    () =>
      [...chapters]
        .sort((a, b) => a.order - b.order)
        .filter(
          (c) => c.isDownloaded !== 'downloaded' && c.isDownloaded !== 'downloading',
        ),
    [chapters],
  );

  const isDownloading = useMemo(
    () => chapters.some((c) => c.isDownloaded === 'downloading'),
    [chapters],
  );

  const remaining = pending.length;
  const options =
    remaining > 0 ? [...BASE_OPTIONS.filter((q) => q < remaining), remaining] : [];

  const onSelect = async (quantity: number) => {
    setIsOpen(false);
    const ids = pending.slice(0, quantity).map((c) => c.id);
    await downloadMultipleChapters(ids);
  };

  const labelFor = (quantity: number) =>
    quantity === remaining && remaining > 1
      ? `Todos (${quantity})`
      : `${quantity} ${quantity === 1 ? 'capítulo' : 'capítulos'}`;

  const title = isDownloading
    ? 'Download em andamento'
    : remaining === 0
      ? 'Tudo já foi baixado'
      : undefined;

  return (
    <div className={styles.wrapper} ref={containerRef}>
      <button
        type="button"
        className={type === 'header' ? styles.actionBtnHeader : styles.download}
        onClick={() => setIsOpen((open) => !open)}
        disabled={remaining === 0 || isDownloading}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={title}
      >
        <Download size={18} />
        {isDownloading ? 'Baixando...' : 'Download'}
      </button>

      {isOpen && (
        <ul className={styles.list} role="menu">
          {options.map((quantity) => (
            <li key={quantity} role="none">
              <button
                type="button"
                className={styles.option}
                role="menuitem"
                onClick={() => onSelect(quantity)}
              >
                {labelFor(quantity)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
