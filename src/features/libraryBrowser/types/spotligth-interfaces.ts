export interface VisitedMarker {
  percent: number;
  label: string;
}

export interface AnnotationItem {
  id: string | number;
  page: number;
  type: 'note' | 'highlight' | 'bookmark';
  content: string;
}

export interface CompiledBookItem {
  id: number;
  name: string;
  coverImage?: string;
  status: string;
  progress?: number;
  isCurrent?: boolean;
}
