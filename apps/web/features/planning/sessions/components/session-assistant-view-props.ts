// Props del selector de deporte del asistente de nueva sesión (Figma 17824-10135).
// La vista es pura: no consulta el catálogo ni navega, sólo pinta lo que recibe.

import type { SportGlyphName } from '@/shared/ui';

export interface AssistantSportOption {
  /** Id del catálogo. Es la clave de selección, nunca el nombre. */
  id: string;
  /** Código del catálogo, el que viaja al editor y al asistente. */
  code: string;
  /** Nombre ya traducido por el catálogo. */
  name: string;
  /**
   * Pictograma, o `undefined` si el frontend no reconoce el deporte. En ese caso se
   * pinta el icono genérico: disfrazar un deporte del pictograma de otro es peor que
   * dejarlo sin identidad (ver `sport-presentation.ts`).
   */
  glyph?: SportGlyphName;
}

export interface AssistantSportGroup {
  id: string;
  label: string;
  sports: AssistantSportOption[];
}

export interface SessionAssistantViewProps {
  /** Secciones con contenido. Una sección vacía no se pinta. */
  groups: AssistantSportGroup[];
  selectedSportId: string | null;
  /** Texto del buscador (controlado por el contenedor). */
  query: string;
  isLoading: boolean;
  isError: boolean;
  /** `true` cuando hay catálogo pero el filtro no deja nada. */
  isEmpty: boolean;
  onQueryChange: (value: string) => void;
  onSelectSport: (sportId: string) => void;
  onBack: () => void;
  onSkip: () => void;
  onContinue: () => void;
  onRetry: () => void;
}
