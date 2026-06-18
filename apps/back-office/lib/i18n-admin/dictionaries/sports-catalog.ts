import type { Locale } from '../locales';

// Diccionario de la página Catálogo de deportes del back-office
// (app/admin/(panel)/sports-catalog/page.tsx). Cubre tabs, columnas de tabla,
// botones de creación, y estados empty/error/loading visibles. Los nombres de
// las pestañas (Sports/Disciplines/Exercises/Factors) son etiquetas de producto
// y se mantienen tal cual en `es`. Añadir un idioma = rellenar su clave.

export interface SportsCatalogDict {
  tabs: {
    sports: string;
    disciplines: string;
    exercises: string;
    factors: string;
    categories: string;
  };
  create: {
    sport: string;
    discipline: string;
    exercise: string;
    factor: string;
    category: string;
  };
  columns: {
    name: string;
    sport: string;
    category: string;
    scope: string;
    exercises: string;
    requiredFactors: string;
    actions: string;
  };
  actions: {
    edit: string;
    translations: string;
  };
  states: {
    loading: string;
    entries: (n: number) => string;
    error: string;
    empty: string;
  };
  scope: {
    allSports: string;
    someSports: (n: number) => string;
  };
  search: { placeholder: string };
  /** Editor master-detail de ejercicios (lista + detalle + selección de factores). */
  exerciseEditor: {
    searchPlaceholder: string;
    results: (n: number) => string;
    requiredFactorsCount: (n: number) => string;
    selected: string;
    view: string;
    detailTitle: string;
    detailSubtitle: string;
    emptyTitle: string;
    emptyBody: string;
    noResultsTitle: string;
    noResultsBody: string;
    fields: {
      sport: string;
      requiredFactors: string;
    };
    factorsHeading: string;
    noFactors: string;
    form: {
      createTitle: string;
      editTitle: string;
      subtitle: string;
      namePlaceholder: string;
      sportPlaceholder: string;
      incompatibleHint: string;
      selectedFactors: string;
      noSelectedFactors: string;
      factorSearchPlaceholder: string;
      noFactorsTitle: string;
      noFactorsBody: string;
      notApplicable: string;
      cancel: string;
      submitCreate: string;
      submitEdit: string;
      saving: string;
    };
    errors: {
      incompatibleFactors: string;
      generic: string;
    };
  };
}

export const sportsCatalogDict: Record<Locale, SportsCatalogDict> = {
  es: {
    tabs: {
      sports: 'Sports',
      disciplines: 'Disciplines',
      exercises: 'Exercises',
      factors: 'Factors',
      categories: 'Factor categories',
    },
    create: {
      sport: 'Nuevo deporte',
      discipline: 'Nueva disciplina',
      exercise: 'Nuevo ejercicio',
      factor: 'Nuevo factor',
      category: 'Nueva categoría',
    },
    columns: {
      name: 'Nombre',
      sport: 'Deporte',
      category: 'Categoría',
      scope: 'Alcance',
      exercises: 'Ejercicios',
      requiredFactors: 'Factores req.',
      actions: 'Acciones',
    },
    actions: {
      edit: 'Editar',
      translations: 'Traducciones',
    },
    states: {
      loading: 'Cargando…',
      entries: (n) => `${n} entradas`,
      error: 'Error al cargar el catálogo',
      empty: 'Sin entradas en el catálogo',
    },
    scope: {
      allSports: 'Todos los deportes',
      someSports: (n) => `${n} deportes`,
    },
    search: { placeholder: 'Buscar…' },
    exerciseEditor: {
      searchPlaceholder: 'Buscar ejercicio o deporte…',
      results: (n) => `${n} resultados`,
      requiredFactorsCount: (n) => `${n} factores requeridos`,
      selected: 'Seleccionado',
      view: 'Ver',
      detailTitle: 'Detalle del ejercicio',
      detailSubtitle: 'Deporte asociado y factores requeridos.',
      emptyTitle: 'Selecciona un ejercicio',
      emptyBody: 'El detalle aparece aquí cuando seleccionas un ejercicio de la lista.',
      noResultsTitle: 'Sin resultados',
      noResultsBody: 'No se encontraron ejercicios con los filtros actuales.',
      fields: {
        sport: 'Deporte',
        requiredFactors: 'Factores requeridos',
      },
      factorsHeading: 'Factores requeridos',
      noFactors: 'El ejercicio no tiene factores requeridos.',
      form: {
        createTitle: 'Nuevo ejercicio',
        editTitle: 'Editar ejercicio',
        subtitle: 'Selecciona el deporte y administra la lista de factores requeridos.',
        namePlaceholder: 'Ej. Saltos pliométricos',
        sportPlaceholder: 'Selecciona un deporte…',
        incompatibleHint:
          'Los factores que no aplican al deporte elegido se bloquean y se quitan al cambiar de deporte.',
        selectedFactors: 'Factores seleccionados',
        noSelectedFactors: 'No hay factores seleccionados todavía.',
        factorSearchPlaceholder: 'Buscar factor por nombre…',
        noFactorsTitle: 'Sin factores',
        noFactorsBody: 'No hay factores que coincidan con el filtro actual.',
        notApplicable: 'No aplica',
        cancel: 'Cancelar',
        submitCreate: 'Crear ejercicio',
        submitEdit: 'Guardar cambios',
        saving: 'Guardando…',
      },
      errors: {
        incompatibleFactors:
          'Hay factores que no aplican al deporte seleccionado. Ajusta la selección.',
        generic: 'No se pudo guardar el ejercicio. Inténtalo de nuevo.',
      },
    },
  },
};
