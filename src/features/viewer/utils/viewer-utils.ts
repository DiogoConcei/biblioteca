import { ChapterView } from '../../../../electron/types/electron-auxiliar.interfaces';
import { TocItem } from '../types/epub-types';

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

// Tira a âncora e a barra inicial: "./Text/cap3.xhtml#s1" -> "Text/cap3.xhtml"
const normalizeHref = (href: string) => href.split('#')[0].replace(/^\.?\//, '');

// O href do sumário e o da seção atual podem ter pastas diferentes
// ("cap3.xhtml" vs "Text/cap3.xhtml"), então comparamos pelo final do caminho
const isSameFile = (a: string, b: string) =>
  a === b || a.endsWith(`/${b}`) || b.endsWith(`/${a}`);

export const findChapterLabel = (toc: TocItem[], currentHref: string): string => {
  if (!currentHref) return '';
  const current = normalizeHref(currentHref);

  const item = toc.find((t) => t.href && isSameFile(normalizeHref(t.href), current));
  return (item?.label || item?.title || '').trim();
};
