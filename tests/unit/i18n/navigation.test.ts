import { localizedHref } from '@/lib/i18n/navigation';
import { describe, expect, it } from 'vitest';

describe('localizedHref', () => {
  it('añade prefijo de locale a una ruta', () => {
    expect(localizedHref('/planning', 'es')).toBe('/es/planning');
    expect(localizedHref('/login', 'en')).toBe('/en/login');
  });

  it('raíz queda como /<locale> sin barra final', () => {
    expect(localizedHref('/', 'es')).toBe('/es');
    expect(localizedHref('/', 'en')).toBe('/en');
  });

  it('normaliza rutas sin barra inicial', () => {
    expect(localizedHref('planning/calendario', 'es')).toBe('/es/planning/calendario');
  });
});
