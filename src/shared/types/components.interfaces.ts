import { Control } from 'react-hook-form';

import { Manga } from '../../../electron/types/manga.interfaces';
import {
  LiteraturesAttributes,
  LiteratureChapterAttributes,
  viewData,
  Locator,
} from '@shared/types/serie-model.interfaces';
import {
  Literatures,
  Status,
  ChapterView,
} from '../../../electron/types/electron-auxiliar.interfaces';
import { Collection, CreateCollectionDTO } from './collections.interfaces';
import { SerieEditForm, SerieForm, SerieData } from './series.interfaces';
import { StoreSerie } from '../store/useSerieStore';

export interface OnlySerieProp {
  manga: Literatures;
}

export type DownloadStatus = 'not_downloaded' | 'downloading' | 'downloaded';

export interface ChaptersInfoProp {
  manga: Manga;
  updateSerie: (path: string, newValue: LiteraturesAttributes) => void;
  updateChapter: (
    index: number,
    path: string,
    newValue: LiteratureChapterAttributes,
  ) => void;
}

export interface PageControlProps {
  currentPage: number;
  TamPages: number;
  prevPage: () => void;
  nextPage: () => void;
  goToPage?: (page: number) => void;
  percent?: number;
  chapterLabel?: string;
}

export interface visualizerProps {
  chapter: ChapterView;
  scale: number;
  setScale: React.Dispatch<React.SetStateAction<number>>;
}

export interface dinamicNavProp {
  isHidden: boolean;
}

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  paginationNumbers: number[];
}

export interface SearchBarProps {
  searchInput: string;
  onSearchChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export interface ComicCardsProps {
  searchInput: string;
}

export interface GlobalContext {
  isHidden: boolean;
  setIsHidden: (value: boolean) => void;
  theme: boolean;
  setTheme: (value: boolean) => void;
}

export interface OnlyDataChangeProp {
  handleDataChange: (key: string, value: string) => void;
}

export interface CostumizeImageProps {
  setImageSrc: (src: string) => void;
  imageSrc: string;
  formSteps: number;
}

export interface IntegrateFormProps {
  setImageSrc: React.Dispatch<React.SetStateAction<string>>;
  archivesPath: string;
  literatureForm: string;
  setFormData: React.Dispatch<React.SetStateAction<SerieForm>>;
}

export interface FormCollectionProps {
  formData: SerieForm;
  setFormData: React.Dispatch<React.SetStateAction<SerieForm>>;
}

export interface FormTagProps {
  setFormData: React.Dispatch<React.SetStateAction<SerieForm>>;
}

export interface CollectionButtonProps {
  serie: StoreSerie;
}

export interface SerieActionProps {
  manga: Literatures;
  updateSerie: (path: string, newValue: LiteraturesAttributes) => Promise<void>;
  updateFavCollection: (serie: Literatures, isFav: boolean) => Promise<boolean>;
}

export interface ErrorScreenProps {
  serieName?: string;
  error: string;
}

export interface FormControllerProps {
  control: Control<SerieEditForm>;
  label?: string;
}

export interface RatingProps {
  serie: StoreSerie;
}

export type FocusedCollectionViewProps = {
  collection: Collection | null;
  activeIndex: number;
  onChangeIndex?: (index: number) => void;
  onOpenReader: (
    e: React.MouseEvent<HTMLButtonElement | SVGElement>,
    serieId: number,
  ) => void;
  onRemoveFromCollection: (collectionName: string, serieId: number) => Promise<boolean>;
  onReorderSeries?: (
    collectionName: string,
    orderedSeriesIds: number[],
  ) => Promise<boolean>;
  onUpdateSerieBackground?: (
    collectionName: string,
    serieId: number,
    path: string | null,
    previewImage?: string | null,
  ) => Promise<boolean>;
};

export interface CreateCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (collection: CreateCollectionDTO) => Promise<void>;
  series: viewData[] | null;
}

export interface SelectedSerieData {
  id: number;
  rating: number;
  status: Status;
}

export interface CreateCollectionFormValues {
  name: string;
  description: string;
  coverType: 'external' | 'series';
  coverImage: string; // usado apenas para preview / upload
  seriesCoverId: string; // id selecionado quando coverType === 'series'
  selectedSeries: SelectedSerieData[];
}

export type SelectOptionValue = string | number;

export type SelectOption<T extends SelectOptionValue = SelectOptionValue> = {
  value: T;
  label: string;
};

export type SelectProps<T extends SelectOptionValue = SelectOptionValue> = {
  options: SelectOption<T>[];
  value?: T;
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  optionClassName?: string;
  dropdownClassName?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  label?: string;
  renderOption?: (option: SelectOption<T>, selected: boolean) => JSX.Element;
};

export default interface CustomTimePickerProps {
  value: string;
  onChange: (time: string) => void;
  minuteStep?: number;
  className?: string;
  buttonClassName?: string;
  dropdownClassName?: string;
  label?: string;
}

export type NavTarget = Locator | { kind: 'href'; href: string };

export interface EpubViewerRef {
  next: () => void;
  prev: () => void;
  goTo: (t: NavTarget) => void;
  onRelocated(cb: (l: Locator) => void): void;
}
export interface PdfViewerRef {
  goToDestination: (dest: unknown) => Promise<void>;
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}
