import type { Locale } from '@/lib/i18n/locales';

type TrainingExplorerDictionary = {
  filters: { explorer: string; resource: string; scope: string };
  resources: { season: string; planification: string; activity: string };
  scopes: { own: string; public: string; all: string };
  training: string;
  title: string;
  description: string;
  own: string;
  public: string;
  loadMore: string;
  viewDetail: string;
  retry: string;
  error: string;
  noPublic: string;
  noResults: string;
  unavailable: string;
  loading: string;
  back: string;
  manageSeason: string;
  publicStructure: string;
  seasonPrefix: string;
};

const es: TrainingExplorerDictionary = {
  filters: { explorer: 'Filtros del explorador', resource: 'Tipo de recurso', scope: 'Alcance' },
  resources: { season: 'Temporadas', planification: 'Planificaciones', activity: 'Actividades' },
  scopes: { own: 'Mis registros', public: 'Públicos', all: 'Todos' },
  training: 'Training',
  title: 'Explorar entrenamiento',
  description: 'Consulta tus registros y la información pública disponible.',
  own: 'Propio',
  public: 'Público',
  loadMore: 'Cargar más',
  viewDetail: 'Ver detalle',
  retry: 'Reintentar',
  error: 'No se pudo cargar el explorador.',
  noPublic: 'No hay registros públicos disponibles.',
  noResults: 'No hay registros para este alcance.',
  unavailable: 'Recurso no disponible',
  loading: 'Cargando detalle…',
  back: 'Volver al explorador',
  manageSeason: 'Gestionar temporada',
  publicStructure: 'Estructura pública',
  seasonPrefix: 'Temporada',
};

export const TRAINING_EXPLORER_DICTIONARIES: Record<Locale, TrainingExplorerDictionary> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
