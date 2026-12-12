import { NavTarget } from '@/shared/types/components.interfaces';
import { Locator } from '@shared/types/serie-model.interfaces';

export type RelocatedCallback = (l: Locator) => void;

export interface ReaderAdapter {
  next(): void;
  prev(): void;
  goTo(l: NavTarget): void;
  onRelocated(cb: RelocatedCallback): void;
}

export type GetAdapterParams = {
  next: ReaderAdapter['next'];
  prev: ReaderAdapter['prev'];
  goTo: ReaderAdapter['goTo'];
  listenerRef: { current: RelocatedCallback | null };
};

export interface UseAutoSaveProps {
  serieId: number;
  chapterId: number;
  enabled?: boolean;
  delay?: number;
}
