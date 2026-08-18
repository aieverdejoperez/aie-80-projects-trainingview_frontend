// El backend elige el idioma del catálogo de deportes leyendo `X-TV-Locale`. Esa cabecera
// la pone el cliente HTTP a partir de lo que el usuario está viendo, porque el middleware
// solo la planta en la petición interna de Next y estas llamadas salen del navegador a
// OTRO origen. Sin esto, un usuario en inglés recibía los deportes en español sin que nada
// fallara de forma visible.

import { describe, expect, it, vi } from 'vitest';

import { resolveRequestLocale } from '@/lib/api/client';

function inBrowserAt(pathname: string, cookie = '') {
  vi.stubGlobal('window', { location: { pathname } });
  vi.stubGlobal('document', { cookie });
}

describe('resolveRequestLocale · el idioma que se le pide al backend', () => {
  it('sale del prefijo de la URL, que es lo que el usuario está viendo', () => {
    inBrowserAt('/en/season/verano-2026/calendar/month');
    expect(resolveRequestLocale()).toBe('en');
  });

  it('cae a la cookie cuando la ruta no lleva prefijo', () => {
    inBrowserAt('/', 'foo=bar; tv_locale=ca; otra=1');
    expect(resolveRequestLocale()).toBe('ca');
  });

  it('la URL manda sobre la cookie: es donde está el usuario ahora', () => {
    // Cambiar de idioma navega antes de que la cookie se actualice; si ganara la cookie,
    // la primera petición tras el cambio respondería en el idioma anterior.
    inBrowserAt('/pt/perfil', 'tv_locale=es');
    expect(resolveRequestLocale()).toBe('pt');
  });

  it('un prefijo que NO es un locale no se confunde con uno', () => {
    inBrowserAt('/api/health');
    expect(resolveRequestLocale()).toBeUndefined();
  });

  it('no envía basura: el backend prefiere caer a su locale fuente', () => {
    inBrowserAt('/', 'tv_locale=klingon');
    expect(resolveRequestLocale()).toBeUndefined();
  });

  it('sin navegador (render en servidor) no hay idioma que enviar', () => {
    vi.stubGlobal('window', undefined);
    expect(resolveRequestLocale()).toBeUndefined();
  });
});
