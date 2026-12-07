import { useCallback, useEffect, useRef } from 'react';
import { Locator, ReadingState } from '@shared/types/serie-model.interfaces';

interface UseAutoSaveProps {
  serieId: number;
  chapterId: number;
  enabled?: boolean;
  delay?: number;
}

export function useAutoSave({
  serieId,
  chapterId,
  enabled = true,
  delay = 3000,
}: UseAutoSaveProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingStateRef = useRef<ReadingState | null>(null);

  const flush = useCallback(async (): Promise<void> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const stateToSave = pendingStateRef.current;
    if (!stateToSave) return;

    pendingStateRef.current = null;
    await window.electronAPI.chapters.saveLastRead(serieId, chapterId, stateToSave);
  }, [serieId, chapterId]);

  const scheduleSave = useCallback(
    (locator: Locator): void => {
      if (!enabled) return;

      pendingStateRef.current = {
        anchor: locator,
        stack: [],
      };

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        void flush();
      }, delay);
    },
    [enabled, delay, flush],
  );

  // Salva ao fechar a janela do Electron
  useEffect(() => {
    const unsubscribe = window.electronAPI.windowAction.onBeforeClose(async () => {
      await flush();
      window.electronAPI.windowAction.confirmReadyToClose();
    });

    return unsubscribe;
  }, [flush]);

  // Salva ao sair da rota do leitor
  useEffect(() => {
    return () => {
      void flush();
    };
  }, [flush]);

  // Atalho manual Ctrl + S
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void flush();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flush]);

  return { scheduleSave, flush };
}
