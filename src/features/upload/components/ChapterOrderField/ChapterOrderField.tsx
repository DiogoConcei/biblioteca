import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import styles from './ChapterOrderField.module.scss';

interface Props {
  sourcePath: string;
  value?: string[];
  onChange: (order: string[]) => void;
}

export default function ChapterOrderField({ sourcePath, value = [], onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dragFrom = useRef(0);

  const open = async () => {
    if (!value.length) onChange(await window.electronAPI.upload.listBooks(sourcePath));
    setIsOpen(true);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <>
      <button type="button" onClick={open} className={styles.orderBtn}>
        Ordenar capítulos
      </button>

      {isOpen && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <ol className={styles.list}>
              {value.map((name, i) => (
                <li
                  key={name}
                  draggable
                  onDragStart={() => (dragFrom.current = i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    move(dragFrom.current, i);
                  }}
                >
                  <span>
                    {i + 1}. {name}
                  </span>
                  <button type="button" aria-label="Subir" onClick={() => move(i, i - 1)}>
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Descer"
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setIsOpen(false)}>
              Concluir
            </button>
          </div>
        </div>
      )}
    </>
  );
}
