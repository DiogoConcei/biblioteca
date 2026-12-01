import { LayoutProps } from '../types/serie.interfaces';
import { ViewMode } from '../../../../electron/types/electron-auxiliar.interfaces';
import { ComponentType } from 'react';
import ListLayout from '../seriePage/ListLayout/ListLayout';
import SpotlightLayout from '../seriePage/SpotlightLayout/SpotlightLayout';

// Isso é realmente uma constante
export const LAYOUTS: Record<ViewMode, ComponentType<LayoutProps>> = {
  [ViewMode.LIST]: ListLayout,
  [ViewMode.GALLERY]: SpotlightLayout,
  [ViewMode.SPOTLIGHT]: ListLayout,
};

//  Isso é uma função (util)
export const isViewMode = (value: unknown): value is ViewMode =>
  Object.values(ViewMode).includes(value as ViewMode);
