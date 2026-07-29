// library-view-props.ts — contrato visual de la pantalla planning/library (R017).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Sólo tipos del contrato (B8): el view nunca toca api/ runtime.

import type { LibraryItem } from '../api/contracts/library.contract';
import type { TemplateApplyTarget, TemplateSeasonOption } from './template-apply-dialog';

export interface LibraryViewProps {
  items: LibraryItem[];
  loading: boolean;
  error: boolean;
  /** Texto de búsqueda actual (controlado por el container). */
  query: string;
  /** Cambia el texto de búsqueda. */
  onQueryChange: (value: string) => void;
  /** Abre un elemento de la biblioteca. */
  onOpen: (item: LibraryItem) => void;
  seasons: TemplateSeasonOption[];
  applyTarget: TemplateApplyTarget | null;
  applyPending: boolean;
  onApplyClose: (open: boolean) => void;
  onApply: (templateId: string, seasonId: string, startDate: string, planName: string) => void;
}
