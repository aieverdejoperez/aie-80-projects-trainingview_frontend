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
  noOwn: string;
  noPublic: string;
  noResults: string;
  noContext: string;
  unavailable: string;
  authenticationRequired: string;
  validationError: string;
  conflictError: string;
  loading: string;
  back: string;
  manageSeason: string;
  publicStructure: string;
  seasonPrefix: string;
};

const es: TrainingExplorerDictionary = {
  filters: {
    explorer: 'Filtros del explorador',
    resource: 'Tipo de recurso',
    scope: 'Alcance',
  },
  resources: {
    season: 'Temporadas',
    planification: 'Planificaciones',
    activity: 'Actividades',
  },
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
  noOwn: 'No tienes registros propios disponibles.',
  noPublic: 'No hay registros públicos disponibles.',
  noResults: 'No hay registros para este alcance.',
  noContext: 'Sin contexto público',
  unavailable: 'Recurso no disponible',
  authenticationRequired: 'La sesión es necesaria para consultar este recurso.',
  validationError: 'La solicitud no es válida.',
  conflictError: 'El recurso cambió. Vuelve a intentarlo.',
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
