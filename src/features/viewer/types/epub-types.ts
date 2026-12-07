import { EpubSettings } from '@/shared/types/settings.interfaces';

// Item de sumário compartilhado por EPUB (href) e PDF (dest)
export type TocItem = {
  href?: string;
  label?: string;
  title?: string;
  dest?: unknown;
};

// Só o que usamos do epub.js (ele não exporta tipos úteis para isso)
export interface EpubLocation {
  start: {
    location: number;
    cfi: string;
    href: string;
  };
}

export interface EpubRendition {
  next: () => Promise<void>;
  prev: () => Promise<void>;
  display: (target?: string) => Promise<void>;
  spread: (mode: 'none' | 'auto') => void;
  currentLocation: () => EpubLocation | null;
  themes: {
    fontSize: (size: string) => void;
    font: (family: string) => void;
    register: (name: string, rules: Record<string, unknown>) => void;
    select: (name: string) => void;
  };
  book: {
    ready: Promise<void>;
    locations: Locations;
    spine: { length: number };
  };
}

export interface Locations {
  length: number;
  total: number;
  generate: (chars: number) => Promise<string[]>;
  cfiFromLocation: (loc: number) => string;
  percentageFromCfi: (cfi: string) => number;
}

export interface EpubViewerProps {
  url: string;
  lastCfi?: string;
  settings: EpubSettings;
  readingMode: 'single' | 'double' | 'vertical';
  onLocationChange: (
    cfi: string,
    page: number,
    total: number,
    percent: number,
    chapterLabel: string,
  ) => void;
  onTocLoaded: (toc: TocItem[]) => void;
}
