import { Locator } from '@shared/types/serie-model.interfaces';
import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import { EpubRendition, Locations, TocItem } from '../types/epub-types';
import { GetAdapterParams, ReaderAdapter } from '../types/reader-types';

export const getLocalUrl = (pathStr: string): string => {
  if (!pathStr || pathStr.startsWith('lib-media://') || pathStr.startsWith('data:'))
    return pathStr;

  const bytes = new TextEncoder().encode(pathStr);
  const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  const encoded = btoa(binString);

  const ext = pathStr.split('.').pop()?.toLowerCase();
  return `lib-media://local/${encoded}.${ext}`;
};

export const epubUrl = (chapter: ChapterView): string | null => {
  if (chapter.originalPath) {
    return getLocalUrl(chapter.originalPath);
  }

  return null;
};

const normalizeHref = (href: string) => href.split('#')[0].replace(/^\.?\//, '');

const isSameFile = (a: string, b: string) =>
  a === b || a.endsWith(`/${b}`) || b.endsWith(`/${a}`);

export const findChapterLabel = (toc: TocItem[], currentHref: string): string => {
  if (!currentHref) return '';
  const current = normalizeHref(currentHref);

  const item = toc.find((t) => t.href && isSameFile(normalizeHref(t.href), current));
  return (item?.label || item?.title || '').trim();
};

export const getAdapter = ({
  next,
  prev,
  goTo,
  listenerRef,
}: GetAdapterParams): ReaderAdapter => ({
  next,
  prev,
  goTo,
  onRelocated: (cb) => {
    listenerRef.current = cb;
  },
});

export const toEpubLocator = (locations: Locations, cfi: string): Locator => {
  return {
    kind: 'cfi',
    cfi: cfi,
    percent: Math.min(1, Math.max(0, locations.percentageFromCfi(cfi))),
  };
};

export const toPdfLocator = (page: number, numPages: number): Locator => ({
  kind: 'page',
  page,
  percent: numPages > 1 ? page / (numPages - 1) : 0,
  totalPages: numPages,
});
