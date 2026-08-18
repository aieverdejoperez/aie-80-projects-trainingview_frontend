// Test de CONTRATO — social-training/routes (rutas compartidas + guardar).
//
// Verifica golden parse del listado + parse de cada SharedRoute + `.strict()`,
// y el response de mutación (save/unsave devuelve la ruta actualizada). LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/routes.json';
import {
  RouteSaveResponseSchema,
  SharedRouteSchema,
  SharedRoutesResponseSchema,
} from './routes.contract';

describe('contrato social-training/routes', () => {
  it('golden: el fixture parsea SharedRoutesResponseSchema sin lanzar', () => {
    expect(() => SharedRoutesResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada ruta del fixture parsea SharedRouteSchema', () => {
    const parsed = SharedRoutesResponseSchema.parse(fixture);
    for (const route of parsed.routes) {
      expect(() => SharedRouteSchema.parse(route)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = SharedRoutesResponseSchema.parse(fixture);
    expect(() => SharedRoutesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una ruta lanza', () => {
    const route = SharedRoutesResponseSchema.parse(fixture).routes[0];
    expect(() => SharedRouteSchema.parse({ ...route, __extra: 1 })).toThrow();
  });

  it('mutación: el response de save/unsave parsea con la ruta actualizada', () => {
    const route = SharedRoutesResponseSchema.parse(fixture).routes[0]!;
    expect(() =>
      RouteSaveResponseSchema.parse({
        route: { ...route, savedByMe: !route.savedByMe },
      }),
    ).not.toThrow();
  });

  it('strict: una clave extra en el response de save lanza', () => {
    const route = SharedRoutesResponseSchema.parse(fixture).routes[0];
    expect(() => RouteSaveResponseSchema.parse({ route, __extra: 1 })).toThrow();
  });
});
