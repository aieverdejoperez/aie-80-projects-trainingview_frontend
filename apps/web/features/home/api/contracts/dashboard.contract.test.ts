// Contrato del dashboard del inicio — contra LO QUE MSW SIRVE DE VERDAD.
//
// ─────────────────────────────────────────────────────────────────────────────
// ESTA SUITE LLEVABA TIEMPO SIN EJECUTARSE, Y NADIE LO SABÍA
//
// Importaba `../mocks/fixtures/home-dashboard.json`, un fichero que **no existe** — ni
// aquí ni en `origin/beta`: la carpeta `mocks/fixtures/` no está. Vite no resuelve el
// import, el fichero no transpila, y vitest lo cuenta como «1 failed suite» sin que
// ninguna prueba se marque en rojo. En un repo donde `npx vitest run` ya arrastra 69
// fallos de base, una suite muerta más no se ve.
//
// Es la tercera vez esta semana que un fallo de esta forma —algo que no llega ni a
// ejecutarse— se lee como que está cubierto.
//
// ─────────────────────────────────────────────────────────────────────────────
// Y AHORA COMPRUEBA ALGO QUE IMPORTA
//
// El golden no se restaura contra un JSON copiado: se recorre la CADENA ENTERA que corre en
// producción, la misma que `getHomeDashboard()` — cuerpo que sirve MSW → `mapHomeDashboard`
// → `HomeDashboardResponseSchema.parse`. Los tres eslabones, no uno.
//
// Importa que sean los tres: `HomeDashboardResponseSchema` describe el modelo YA MAPEADO,
// no el DTO del backend, así que un test que le pasara el cuerpo crudo del mock estaría
// comprobando dos cosas que nunca se tocan. Y el eslabón que se rompe es justo el del
// medio: es lo que pasó el 29-08-2026 en Programación, donde un campo del backend contra un
// `.strict()` dejó la pantalla en blanco sin un solo error visible.

import { describe, expect, it } from 'vitest';

import { mapHomeDashboard } from '../mappers/dashboard.mapper';
import { conDatos, primerDia } from '../mocks/dashboard.handlers';
import { HomeDashboardResponseSchema, HomeStatSchema } from './dashboard.contract';

type DtoDelHome = Parameters<typeof mapHomeDashboard>[0];

/** Lo que la pantalla acaba recibiendo: mock → mapper, igual que `getHomeDashboard()`. */
const comoLlegaALaVista = (cuerpo: unknown) => mapHomeDashboard(cuerpo as DtoDelHome);

describe('home · dashboard.contract', () => {
  describe('lo que MSW sirve casa con el contrato', () => {
    it('el usuario CON datos parsea sin lanzar', () => {
      expect(() => HomeDashboardResponseSchema.parse(comoLlegaALaVista(conDatos()))).not.toThrow();
    });

    it('el usuario del PRIMER DÍA parsea sin lanzar', () => {
      // La otra mitad del mock. Es la que se sirve con `VACIO = true`, y si sólo se
      // comprobara la primera, cambiar el interruptor rompería el inicio en silencio.
      expect(() => HomeDashboardResponseSchema.parse(comoLlegaALaVista(primerDia()))).not.toThrow();
    });

    it('conserva todas las tarjetas de estadística', () => {
      const servido = comoLlegaALaVista(conDatos());
      const parseado = HomeDashboardResponseSchema.parse(servido);
      expect(parseado.stats).toHaveLength(servido.stats.length);
    });
  });

  describe('strict', () => {
    it('CONTROL · rechaza un campo inesperado en la respuesta', () => {
      // Es el control de las tres de arriba: sin `.strict()` mordiendo, un esquema que
      // aceptara cualquier cosa las pasaría las tres.
      expect(() =>
        HomeDashboardResponseSchema.parse({
          ...comoLlegaALaVista(conDatos()),
          __extra: 1,
        }),
      ).toThrow();
    });

    it('CONTROL · rechaza un campo inesperado en una tarjeta de estadística', () => {
      const [primera] = comoLlegaALaVista(conDatos()).stats;
      expect(() => HomeStatSchema.parse({ ...primera, __extra: 1 })).toThrow();
    });
  });
});
