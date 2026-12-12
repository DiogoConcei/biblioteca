import { LayoutProps } from '../types/serie.interfaces';
import { ViewMode } from '@shared/types/serie-model.interfaces';
import { ComponentType } from 'react';
import ListLayout from '../seriePage/ListLayout/ListLayout';
import SpotlightLayout from '../seriePage/SpotlightLayout/SpotlightLayout';
import GalleryLayout from '../seriePage/GalleryLayout/GalleryLayout';

export const LAYOUTS: Record<ViewMode, ComponentType<LayoutProps>> = {
  [ViewMode.LIST]: ListLayout,
  [ViewMode.GALLERY]: GalleryLayout,
  [ViewMode.SPOTLIGHT]: SpotlightLayout,
};

//  Isso é uma função (util)
export const isViewMode = (value: unknown): value is ViewMode =>
  Object.values(ViewMode).includes(value as ViewMode);
