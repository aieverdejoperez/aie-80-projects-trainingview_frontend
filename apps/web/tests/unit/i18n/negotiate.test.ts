import {
  localeFromAcceptLanguage,
  negotiateLocale,
  parseAcceptLanguage,
} from '@/lib/i18n/negotiate';
import { describe, expect, it } from 'vitest';

describe('parseAcceptLanguage', () => {
  it('ordena por q descendente', () => {
    expect(parseAcceptLanguage('en;q=0.8,es;q=0.9,fr;q=0.5')).toEqual(['es', 'en', 'fr']);
  });
  it('q por defecto 1 para el primero', () => {
    expect(parseAcceptLanguage('es-ES,es;q=0.9,en;q=0.8')).toEqual(['es-es', 'es', 'en']);
  });
  it('cabecera vacía → []', () => {
    expect(parseAcceptLanguage('')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
  });
});

// NOTA TV-472: estos tests corren sin `NEXT_PUBLIC_ENABLED_LOCALES` definido, así
// que ENABLED_LOCALES cae a su default ['es'] (= comportamiento MVP producción).
// Por eso la negociación clampa a `es` aunque el navegador pida otro idioma: una
// redirección nunca debe apuntar a un locale que va a 404 por falta de copy.
describe('localeFromAcceptLanguage (clampa a locales habilitados — TV-472)', () => {
  it('español → es', () => {
    expect(localeFromAcceptLanguage('es-ES,es;q=0.9,en;q=0.8')).toBe('es');
  });
  it('catalán → es', () => {
    expect(localeFromAcceptLanguage('ca-ES,ca;q=0.9,es;q=0.8')).toBe('es');
  });
  it('inglés → es en MVP (en preferido pero no habilitado → cae al default)', () => {
    // Con copy EN publicado (ENABLED_LOCALES incluye en) resolvería a 'en'.
    expect(localeFromAcceptLanguage('en-US,en;q=0.9')).toBe('es');
  });
  it('otro idioma (francés, alemán) → es en MVP (preferiría en, no habilitado)', () => {
    expect(localeFromAcceptLanguage('fr-FR,fr;q=0.9')).toBe('es');
    expect(localeFromAcceptLanguage('de-DE,de;q=0.9,es;q=0.3')).toBe('es');
  });
  it('sin cabecera → default del proyecto (es)', () => {
    expect(localeFromAcceptLanguage(null)).toBe('es');
    expect(localeFromAcceptLanguage('')).toBe('es');
  });
});

describe('negotiateLocale', () => {
  it('cookie de preferencia habilitada gana sobre Accept-Language', () => {
    // 'es' está habilitado; gana sobre un Accept-Language en inglés.
    expect(negotiateLocale('en-US,en', 'es')).toBe('es');
  });
  it('sin cookie válida, usa Accept-Language (clampado a habilitados)', () => {
    // en no habilitado en MVP → cae a es.
    expect(negotiateLocale('en-US,en', null)).toBe('es');
    expect(negotiateLocale('es-ES,es', 'xx')).toBe('es');
  });
  it('cookie con locale soportado pero NO habilitado (fr en MVP) se ignora (TV-472)', () => {
    // Una cookie 'fr' no debe forzar una redirección a /fr/ que acabaría en 404;
    // se cae al Accept-Language clampado a habilitados.
    expect(negotiateLocale('es-ES,es', 'fr')).toBe('es');
  });
});
