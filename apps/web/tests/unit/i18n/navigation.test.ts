import { localizedHref } from '@/lib/i18n/navigation';
import { describe, expect, it } from 'vitest';

describe('localizedHref', () => {
  it('añade prefijo de locale a una ruta', () => {
    expect(localizedHref('/season', 'es')).toBe('/es/season');
    expect(localizedHref('/auth/login', 'en')).toBe('/en/auth/login');
  });

  it('raíz queda como /<locale> sin barra final', () => {
    expect(localizedHref('/', 'es')).toBe('/es');
    expect(localizedHref('/', 'en')).toBe('/en');
  });

  it('normaliza rutas sin barra inicial', () => {
    expect(localizedHref('season/calendar', 'es')).toBe('/es/season/calendar');
  });
});
