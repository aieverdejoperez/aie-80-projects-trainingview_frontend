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

  it('no duplica el prefijo si la ruta ya empieza con un locale soportado', () => {
    expect(localizedHref('/es/season', 'es')).toBe('/es/season');
    expect(localizedHref('/en/auth/login', 'es')).toBe('/en/auth/login');
    expect(localizedHref('/es', 'es')).toBe('/es');
  });

  it('añade el prefijo si la ruta empieza con algo que parece un locale pero no lo es', () => {
    expect(localizedHref('/espana/season', 'es')).toBe('/es/espana/season');
  });
});
