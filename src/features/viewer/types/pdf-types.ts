import type * as pdfjsLib from 'pdfjs-dist';

import { TocItem } from './epub-types';

export interface PdfPageProps {
  pdfDocument: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
}

export interface PdfViewerProps {
  path: string;
  currentPage: number;
  scale: number;
  readingMode: 'single' | 'double' | 'vertical';
  onPdfLoaded: (
    pdf: pdfjsLib.PDFDocumentProxy,
    totalPages: number,
    outline: TocItem[],
  ) => void;
  onPageChange: (page: number) => void;
}
