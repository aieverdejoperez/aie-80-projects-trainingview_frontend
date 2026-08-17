import type { Locale } from '../locales';

// Diccionario de la pagina Catalogo de deportes del back-office.
// Cubre tabs, columnas de tabla, botones de creacion y estados visibles.

export interface SportsCatalogDict {
  tabs: {
    sports: string;
    disciplines: string;
    exercises: string;
    metrics: string;
    factors: string;
    categories: string;
    intensityProfiles: string;
    pro: string;
  };
  create: {
    sport: string;
    discipline: string;
    exercise: string;
    metric: string;
    factor: string;
    category: string;
    intensityProfile: string;
  };
  columns: {
    code: string;
    name: string;
    color: string;
    sport: string;
    measure: string;
    category: string;
    scope: string;
    exercises: string;
    requiredFactors: string;
    status: string;
    actions: string;
  };
  // Color del deporte. Sin color es un estado real (la app pinta el pictograma en
  // gris neutro), así que en la tabla se dice con palabras, no solo con la muestra.
  sportColor: {
    none: string;
    noneTitle: string;
    swatchTitle: (hex: string) => string;
  };
  actions: {
    edit: string;
    delete: string;
    translations: string;
    metrics: string;
    zones: string;
    deactivate: string;
    reactivate: string;
  };
  // Baja reversible de una entrada del catálogo. Los textos son de género neutro
  // ("en alta" / "de baja", nunca "activo"/"activa") porque el mismo diccionario
  // sirve a deportes (masculino) y disciplinas (femenino).
  activeState: {
    active: string;
    inactive: string;
    working: string;
    error: string;
    confirm: {
      title: (name: string) => string;
      intro: (name: string) => string;
      consequenceApp: string;
      consequenceHistory: string;
      consequenceReversible: string;
      cancel: string;
      submit: string;
    };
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
  metricsCatalog: {
    title: string;
    listTitle: string;
    listSubtitle: string;
    newMetric: string;
    retry: string;
    emptyTitle: string;
    emptyBody: string;
    columns: {
      name: string;
      measure: string;
      actions: string;
    };
    form: {
      createTitle: string;
      editTitle: string;
      createSubtitle: string;
      editSubtitle: string;
      name: string;
      measure: string;
      namePlaceholder: string;
      measurePlaceholder: string;
      reset: string;
      cancel: string;
      submitCreate: string;
      submitEdit: string;
      saving: string;
    };
    errors: {
      load: string;
      save: string;
      field: string;
    };
  };
  intensityMetrics: {
    title: string;
    assignedTitle: string;
    assignedSubtitle: string;
    availableTitle: string;
    availableSubtitle: string;
    searchPlaceholder: string;
    emptyAssignedTitle: string;
    emptyAssignedBody: string;
    emptyAvailableTitle: string;
    emptyAvailableBody: string;
    columns: {
      name: string;
      measure: string;
      actions: string;
    };
    form: {
      cancel: string;
      save: string;
      saving: string;
    };
    errors: {
      load: string;
      save: string;
      field: string;
    };
  };
  intensityZones: {
    title: string;
    listTitle: string;
    listSubtitle: string;
    addZone: string;
    addSubzone: string;
    retry: string;
    emptyTitle: string;
    emptyBody: string;
    noMetricsTitle: string;
    noMetricsBody: string;
    columns: {
      label: string;
      zoneNumber: string;
      subzoneCode: string;
      lowerValue: string;
      upperValue: string;
      actions: string;
    };
    form: {
      cancel: string;
      save: string;
      saving: string;
      removeRow: string;
    };
    errors: {
      load: string;
      save: string;
      field: string;
      range: string;
      continuity: string;
    };
  };
}

export const sportsCatalogDict: Record<Locale, SportsCatalogDict> = {
  es: {
    tabs: {
      sports: 'Actividades',
      disciplines: 'Modalidades',
      exercises: 'Variantes de ejercicios',
      metrics: 'Métricas',
      factors: 'Factores',
      categories: 'Categorías de factores',
      intensityProfiles: 'Perfiles de intensidad',
      pro: 'PRO',
    },
    create: {
      sport: 'Nueva actividad',
      discipline: 'Nueva disciplina',
      exercise: 'Nuevo ejercicio',
      metric: 'Nueva métrica',
      factor: 'Nuevo factor',
      category: 'Nueva categoría',
      intensityProfile: 'Nuevo perfil',
    },
    columns: {
      code: 'Código',
      name: 'Nombre',
      color: 'Color',
      sport: 'Deporte',
      measure: 'Medida',
      category: 'Categoría',
      scope: 'Alcance',
      exercises: 'Variantes de ejercicio',
      requiredFactors: 'Factores req.',
      status: 'Estado',
      actions: 'Acciones',
    },
    actions: {
      edit: 'Editar',
      delete: 'Eliminar',
      translations: 'Traducciones',
      metrics: 'Métricas',
      zones: 'Zonas',
      deactivate: 'Dar de baja',
      reactivate: 'Reactivar',
    },
    sportColor: {
      none: 'Sin color',
      noneTitle: 'Este deporte no tiene color asignado',
      swatchTitle: (hex) => `Color del deporte: ${hex}`,
    },
    activeState: {
      active: 'En alta',
      inactive: 'De baja',
      working: 'Guardando…',
      error: 'No se pudo cambiar el estado. Inténtalo de nuevo.',
      confirm: {
        title: (name) => `Dar de baja «${name}»`,
        intro: (name) =>
          `«${name}» dejará de estar disponible en la app, pero no se borra nada del sistema.`,
        consequenceApp:
          'Deja de poder elegirse en la app: nadie podrá seleccionar esta entrada al registrar nuevas actividades.',
        consequenceHistory:
          'El histórico se conserva: las actividades ya registradas mantienen su nombre y se siguen viendo igual.',
        consequenceReversible:
          'Es reversible: se puede volver a dar de alta desde esta misma tabla cuando quieras.',
        cancel: 'Cancelar',
        submit: 'Dar de baja',
      },
    },
    states: {
      loading: 'Cargando…',
      entries: (n) => `${n} entradas`,
      error: 'No se pudieron cargar los datos del catálogo.',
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
    metricsCatalog: {
      title: 'Catálogo de métricas',
      listTitle: 'Métricas configuradas',
      listSubtitle:
        'Cada métrica pertenece al catálogo global y puede reutilizarse en disciplinas.',
      newMetric: 'Nueva métrica',
      retry: 'Reintentar',
      emptyTitle: 'No hay métricas configuradas',
      emptyBody:
        'Crea la primera métrica del catálogo global para poder asignarla después a disciplinas.',
      columns: {
        name: 'Nombre',
        measure: 'Medida',
        actions: 'Acciones',
      },
      form: {
        createTitle: 'Nueva métrica',
        editTitle: 'Editar métrica',
        createSubtitle: 'Define una métrica reutilizable en disciplinas y zonas.',
        editSubtitle: 'Modifica el nombre o la medida de la métrica seleccionada.',
        name: 'Nombre',
        measure: 'Medida',
        namePlaceholder: 'Ej. Potencia umbral',
        measurePlaceholder: 'Ej. W, bpm, min/100m',
        reset: 'Limpiar formulario',
        cancel: 'Cerrar',
        submitCreate: 'Crear métrica',
        submitEdit: 'Guardar cambios',
        saving: 'Guardando...',
      },
      errors: {
        load: 'No se pudieron cargar las métricas.',
        save: 'No se pudo guardar la métrica. Inténtalo de nuevo.',
        field: 'Revisa los campos de la métrica.',
      },
    },
    intensityMetrics: {
      title: 'Configuración de métricas de disciplina',
      assignedTitle: 'Métricas asignadas',
      assignedSubtitle: 'Añade o quita métricas del catálogo global para esta disciplina.',
      availableTitle: 'Catálogo global de métricas',
      availableSubtitle: 'Selecciona una o varias métricas configuradas para asignarlas.',
      searchPlaceholder: 'Buscar métrica...',
      emptyAssignedTitle: 'No hay métricas asignadas',
      emptyAssignedBody: 'Selecciona métricas del catálogo global para esta disciplina.',
      emptyAvailableTitle: 'No hay métricas disponibles',
      emptyAvailableBody: 'No existen más métricas por asignar a esta disciplina.',
      columns: {
        name: 'Nombre',
        measure: 'Medida',
        actions: 'Acciones',
      },
      form: {
        cancel: 'Cerrar',
        save: 'Guardar cambios',
        saving: 'Guardando...',
      },
      errors: {
        load: 'No se pudieron cargar las métricas de la disciplina.',
        save: 'No se pudieron guardar las métricas de la disciplina. Inténtalo de nuevo.',
        field: 'Revisa la selección de métricas.',
      },
    },
    intensityZones: {
      title: 'Configuración de zonas de intensidad',
      listTitle: 'Tabla de zonas',
      listSubtitle: 'Edita la secuencia de zonas y los valores de cada métrica configurada.',
      addZone: 'Añadir zona',
      addSubzone: 'Añadir subzona',
      retry: 'Reintentar',
      emptyTitle: 'No hay tabla de zonas',
      emptyBody:
        'Aún no existe una configuración guardada para esta disciplina. Añade subzonas para construir la tabla completa.',
      noMetricsTitle: 'No hay métricas configuradas',
      noMetricsBody:
        'Configura primero las métricas de intensidad de la disciplina para poder definir zonas.',
      columns: {
        label: 'Etiqueta',
        zoneNumber: 'Zona',
        subzoneCode: 'Subzona',
        lowerValue: 'Desde',
        upperValue: 'Hasta',
        actions: 'Acciones',
      },
      form: {
        cancel: 'Cerrar',
        save: 'Guardar zonas',
        saving: 'Guardando...',
        removeRow: 'Eliminar fila',
      },
      errors: {
        load: 'No se pudieron cargar las zonas de intensidad.',
        save: 'No se pudieron guardar las zonas. Inténtalo de nuevo.',
        field: 'Revisa los valores introducidos en la tabla.',
        range: 'El rango de la métrica no es válido en',
        continuity: 'La secuencia de la métrica no es continua entre',
      },
    },
  },
};
