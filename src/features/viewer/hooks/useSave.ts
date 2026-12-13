import { useCallback, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Locator, ReadingState } from '@shared/types/serie-model.interfaces';
import { extractErrorMessage } from '@/shared/utils/toast';
import { UseAutoSaveProps } from '../types/reader-types';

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
    try {
      const response = await window.electronAPI.chapters.saveLastRead(
        serieId,
        chapterId,
        stateToSave,
      );
      if (!response.success) {
        console.error('[autosave] falhou:', response.error);
        pendingStateRef.current ??= stateToSave;
        toast.error(
          response.error || 'Não foi possível salvar o progresso de leitura.',
        );
      }
    } catch (error: unknown) {
      console.error('[autosave] erro inesperado:', error);
      pendingStateRef.current ??= stateToSave;
      toast.error(
        extractErrorMessage(
          error,
          'Não foi possível salvar o progresso de leitura.',
        ),
      );
    }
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

  useEffect(() => {
    const unsubscribe = window.electronAPI.windowAction.onBeforeClose(async () => {
      try {
        await flush();
      } finally {
        window.electronAPI.windowAction.confirmReadyToClose();
      }
    });
    return unsubscribe;
  }, [flush]);

  useEffect(() => {
    return () => {
      void flush();
    };
  }, [flush]);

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
