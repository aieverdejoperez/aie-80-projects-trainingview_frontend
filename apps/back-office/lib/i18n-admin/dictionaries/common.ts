import type { Locale } from '../locales';

// Diccionario de textos comunes del back-office (botones y estados reusados en
// varias superficies). Una sola fuente para "Guardar", "Cancelar", "Cargando…",
// etc. Añadir un idioma = rellenar su clave con el mismo shape.

export interface CommonDict {
  save: string;
  cancel: string;
  new: string;
  edit: string;
  delete: string;
  loading: string;
  search: string;
  confirm: string;
  close: string;
  back: string;
  empty: string;
  error: string;
}

export const commonDict: Record<Locale, CommonDict> = {
  es: {
    save: 'Guardar',
    cancel: 'Cancelar',
    new: 'Nuevo',
    edit: 'Editar',
    delete: 'Eliminar',
    loading: 'Cargando…',
    search: 'Buscar',
    confirm: 'Confirmar',
    close: 'Cerrar',
    back: 'Volver',
    empty: 'Sin resultados',
    error: 'Ha ocurrido un error',
  },
};
