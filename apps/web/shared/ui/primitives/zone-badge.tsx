'use client';

export type ZoneCode = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5' | string;

export interface ZoneColorInfo {
  code: string;
  token: string;
  bgClass: string;
  textClass: string;
  /**
   * La tinta que se LEE sobre esta zona, como valor CSS (no como clase). Existe porque
   * `textClass` sólo sirve donde se pinta con `className`, y los tres sitios que dibujan la
   * pastilla lo hacen con `style={{ backgroundColor: token }}` — así que fijaban la tinta a
   * mano en onyx e **ignoraban el `text-white` que este mismo fichero ya devolvía para Z5**.
   * Dos fuentes de verdad para la misma decisión, y ganaba la equivocada.
   *
   * Contraste WCAG medido de cada zona con tinta onyx: Z1 7,42 · Z2 8,01 ·
   * Z3 5,70 · Z4 4,54 · **Z5 2,89 — suspende**. Con blanco, Z5 da 5,91. Por eso sólo Z5
   * cambia de tinta: no se toca el relleno, que es regla escrita del proyecto.
   */
  ink: string;
  label: string;
}

export function getZoneColorInfo(zone?: string): ZoneColorInfo {
  const normalized = (zone || 'Z1').toUpperCase().trim();
  if (normalized.includes('Z1')) {
    return {
      code: 'Z1',
      token: 'var(--color-zone-1)',
      bgClass: 'bg-[color:var(--color-zone-1)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      ink: 'var(--color-on-zone-1)',
      label: 'Z1 Recuperación',
    };
  }
  if (normalized.includes('Z2')) {
    return {
      code: 'Z2',
      token: 'var(--color-zone-2)',
      bgClass: 'bg-[color:var(--color-zone-2)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      ink: 'var(--color-on-zone-2)',
      label: 'Z2 Fondo',
    };
  }
  if (normalized.includes('Z3')) {
    return {
      code: 'Z3',
      token: 'var(--color-zone-3)',
      bgClass: 'bg-[color:var(--color-zone-3)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      ink: 'var(--color-on-zone-3)',
      label: 'Z3 Tempo',
    };
  }
  if (normalized.includes('Z4')) {
    return {
      code: 'Z4',
      token: 'var(--color-zone-4)',
      bgClass: 'bg-[color:var(--color-zone-4)]',
      textClass: 'text-[color:var(--color-text-strong)]',
      ink: 'var(--color-on-zone-4)',
      label: 'Z4 Umbral',
    };
  }
  return {
    code: 'Z5',
    token: 'var(--color-zone-5)',
    bgClass: 'bg-[color:var(--color-zone-5)]',
    textClass: 'text-white',
    ink: 'var(--color-on-zone-5)',
    label: 'Z5 VO₂ Máx',
  };
}
