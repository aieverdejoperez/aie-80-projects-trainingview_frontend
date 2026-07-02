// Tests unitarios — slug de temporada (season-slug.ts).
// Cubre: slugify con acentos/ñ, resolución solo por sufijo (rename no rompe),
// slug solo-sufijo, sufijo ambiguo → null, slug desconocido → null, y helpers
// de pathname (canonicalización y extracción de sub-ruta).

import { describe, expect, it } from 'vitest';
import {
  buildSeasonSlug,
  extractSeasonSubpath,
  replaceSeasonSlugInPathname,
  resolveSeasonIdFromSlug,
  withSeasonSlug,
} from './season-slug';

describe('buildSeasonSlug', () => {
  it('slugifica el nombre (acentos, ñ, mayúsculas) y añade el sufijo del id', () => {
    // Sufijo = últimos 6 alfanuméricos del id ('planabc9le1x2' → '9le1x2'), lowercase.
    expect(buildSeasonSlug({ id: 'plan_abc_9le1x2', name: 'Planning añual triatlón 2026' })).toBe(
      'planning-anual-triatlon-2026-9le1x2',
    );
  });

  it('con nombre vacío devuelve solo el sufijo', () => {
    expect(buildSeasonSlug({ id: 'sample-1', name: '   ' })).toBe('ample1');
  });
});

describe('resolveSeasonIdFromSlug', () => {
  const available = [{ id: 'sample-1' }, { id: 'plan_mc41k2_9le1x' }];

  it('resuelve por sufijo aunque el nombre del slug esté stale (rename no rompe)', () => {
    expect(resolveSeasonIdFromSlug('nombre-viejo-cualquiera-ample1', available)).toBe('sample-1');
    expect(resolveSeasonIdFromSlug('otra-cosa-29le1x', available)).toBe('plan_mc41k2_9le1x');
  });

  it('tolera un slug que sea solo el sufijo', () => {
    expect(resolveSeasonIdFromSlug('ample1', available)).toBe('sample-1');
  });

  it('slug desconocido → null', () => {
    expect(resolveSeasonIdFromSlug('temporada-inexistente-zzzzzz', available)).toBeNull();
    expect(resolveSeasonIdFromSlug('', available)).toBeNull();
  });

  it('sufijo ambiguo (dos ids con el mismo sufijo) → null', () => {
    const ambiguous = [{ id: 'a-suf9x1' }, { id: 'b-suf9x1' }];
    expect(resolveSeasonIdFromSlug('lo-que-sea-suf9x1', ambiguous)).toBeNull();
  });
});

describe('helpers de pathname', () => {
  it('withSeasonSlug interpola el token del template', () => {
    expect(withSeasonSlug('/season/[seasonSlug]/calendar', 'plan-x-ample1')).toBe(
      '/season/plan-x-ample1/calendar',
    );
  });

  it('replaceSeasonSlugInPathname canonicaliza preservando locale y sub-ruta', () => {
    expect(replaceSeasonSlugInPathname('/es/season/viejo-ample1/seasons', 'nuevo-ample1')).toBe(
      '/es/season/nuevo-ample1/seasons',
    );
  });

  it('extractSeasonSubpath entiende rutas con slug, legacy sin slug y anidadas', () => {
    expect(extractSeasonSubpath('/es/season/plan-x-ample1/calendar')).toBe('calendar');
    expect(extractSeasonSubpath('/season/sessions/editor')).toBe('sessions/editor');
    expect(extractSeasonSubpath('/es/season/plan-x-ample1/sessions/editor')).toBe(
      'sessions/editor',
    );
    expect(extractSeasonSubpath('/es/home')).toBeNull();
    expect(extractSeasonSubpath('/es/season/plan-x-ample1')).toBeNull();
  });
});
