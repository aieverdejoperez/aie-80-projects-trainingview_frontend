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

describe('localeFromAcceptLanguage', () => {
  it('español → es', () => {
    expect(localeFromAcceptLanguage('es-ES,es;q=0.9,en;q=0.8')).toBe('es');
  });
  it('catalán → es', () => {
    expect(localeFromAcceptLanguage('ca-ES,ca;q=0.9,es;q=0.8')).toBe('es');
  });
  it('inglés → en', () => {
    expect(localeFromAcceptLanguage('en-US,en;q=0.9')).toBe('en');
  });
  it('otro idioma (francés, alemán) → en', () => {
    expect(localeFromAcceptLanguage('fr-FR,fr;q=0.9')).toBe('en');
    expect(localeFromAcceptLanguage('de-DE,de;q=0.9,es;q=0.3')).toBe('en');
  });
  it('idioma de mayor preferencia decide (es secundario no gana)', () => {
    // El usuario prefiere francés; aunque entienda algo de español, su idioma es fr → en.
    expect(localeFromAcceptLanguage('fr;q=0.9,es;q=0.8')).toBe('en');
  });
  it('sin cabecera → default del proyecto (es)', () => {
    expect(localeFromAcceptLanguage(null)).toBe('es');
    expect(localeFromAcceptLanguage('')).toBe('es');
  });
});

describe('negotiateLocale', () => {
  it('cookie de preferencia válida gana sobre Accept-Language', () => {
    expect(negotiateLocale('en-US,en', 'es')).toBe('es');
    expect(negotiateLocale('es-ES,es', 'en')).toBe('en');
  });
  it('sin cookie válida, usa Accept-Language', () => {
    expect(negotiateLocale('en-US,en', null)).toBe('en');
    expect(negotiateLocale('es-ES,es', 'xx')).toBe('es');
  });
  it('cookie con locale soportado fuera de MVP (fr) se respeta (predomina elección)', () => {
    expect(negotiateLocale('es-ES,es', 'fr')).toBe('fr');
  });
});
