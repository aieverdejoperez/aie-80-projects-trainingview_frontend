// Tests de contrato — my-coaches (GET planning/my-coaches → { coaches: Coach[] }).
// FRONTEND-FIRST (TV-699): el fixture my-coaches.json ES la spec. Sin request Zod
// → solo golden + strict.

import { describe, expect, it } from 'vitest';

import seasonListFx from '../../../seasons/api/mocks/fixtures/season-list.json';
import myCoachesFx from '../mocks/fixtures/my-coaches.json';
import personActivityFx from '../mocks/fixtures/person-activity.json';
import { CoachRequestSchema, CoachSchema, MyCoachesResponseSchema } from './my-coaches.contract';

describe('contrato my-coaches', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture my-coaches parsea contra MyCoachesResponseSchema', () => {
    expect(() => MyCoachesResponseSchema.parse(myCoachesFx)).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en el wrapper lanza ─────────────────
  it('rechaza una clave inesperada en la respuesta (strict muerde)', () => {
    const valid = MyCoachesResponseSchema.parse(myCoachesFx);
    expect(() => MyCoachesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 2-bis · strict: clave inesperada en un coach lanza ───────────────
  it('rechaza una clave inesperada en un Coach (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    expect(() => CoachSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('rechaza un Coach con relationship fuera del enum', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    expect(() => CoachSchema.parse({ ...first, relationship: 'blocked' })).toThrow();
  });

  // ─── La CONCESIÓN es el campo con más peso de la pantalla ──────────────────
  // Cuatro booleanos OBLIGATORIOS: si uno pudiera llegar ausente, la fila de permisos
  // pintaría "no ve tu salud" sobre un `undefined` que en realidad no sabemos qué es.
  // Un permiso que no se conoce no se puede enseñar como denegado.
  it('exige los cuatro permisos dentro de una concesión', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const [grant] = first!.grants;
    const { health: _omitted, ...partial } = grant!.access;
    expect(() =>
      CoachSchema.parse({ ...first, grants: [{ ...grant, access: partial }] }),
    ).toThrow();
  });

  it('rechaza una clave inesperada dentro de access (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const [grant] = first!.grants;
    expect(() =>
      CoachSchema.parse({
        ...first,
        grants: [{ ...grant, access: { ...grant!.access, __extra: true } }],
      }),
    ).toThrow();
  });

  // ─── EL ÁMBITO NO PUEDE FALTAR ─────────────────────────────────────────────
  // Éstos son los tests del error que se corrigió: los permisos vivían sueltos, sin
  // decir sobre qué alcanzaban, y la pantalla enseñaba a un preparador invitado a UNA
  // temporada como si viera todas. Un permiso sin ámbito no se puede ni guardar.
  it('una concesión sin ámbito no parsea', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const [grant] = first!.grants;
    const { target: _omitted, ...sinAmbito } = grant!;
    expect(() => CoachSchema.parse({ ...first, grants: [sinAmbito] })).toThrow();
  });

  it('una concesión a una temporada tiene que decir a qué temporada', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const [grant] = first!.grants;
    expect(() =>
      CoachSchema.parse({
        ...first,
        grants: [{ ...grant, target: { kind: 'season', seasonId: null, seasonName: null } }],
      }),
    ).toThrow();
  });

  it('una concesión sin id no parsea: es lo que la mutación necesita para retirarla', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).coaches;
    const [grant] = first!.grants;
    const { id: _omitted, ...sinId } = grant!;
    expect(() => CoachSchema.parse({ ...first, grants: [sinId] })).toThrow();
  });

  // El caso que el modelo viejo NO SABÍA representar, y por el que se cambió: una misma
  // persona con acceso a dos temporadas y permisos distintos en cada una.
  it('el fixture cubre a alguien con dos concesiones de ámbitos distintos', () => {
    const { coaches } = MyCoachesResponseSchema.parse(myCoachesFx);
    const varias = coaches.find((c) => c.grants.length > 1);
    expect(varias).toBeDefined();
    const ambitos = varias!.grants.map((g) => g.target.seasonId ?? g.target.kind);
    expect(new Set(ambitos).size).toBe(varias!.grants.length);
  });

  // Una relación terminada llega SIN concesiones. Cuatro booleanos en `false` describían
  // lo mismo, pero se podían volver a encender por descuido; la lista vacía, no.
  it('una relación pasada no conserva ninguna concesión', () => {
    const { coaches } = MyCoachesResponseSchema.parse(myCoachesFx);
    for (const coach of coaches.filter((c) => c.relationship === 'past')) {
      expect(coach.grants).toHaveLength(0);
    }
  });

  it('el fixture trae un nombre traducido por cada deporte', () => {
    // El `code` ("trailrunning") no se enseña nunca: la pantalla pinta `sportLabels`.
    // Si llegaran descuadrados, una baldosa se quedaría sin nombre o al revés.
    for (const coach of MyCoachesResponseSchema.parse(myCoachesFx).coaches) {
      expect(coach.sportLabels).toHaveLength(coach.sports.length);
    }
  });

  it('rechaza una solicitud entrante con clave inesperada (strict muerde)', () => {
    const [first] = MyCoachesResponseSchema.parse(myCoachesFx).requests;
    expect(() => CoachRequestSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  // ─── Coherencia entre fixtures: las temporadas de los grants EXISTEN ─────────
  //
  // EL FALLO QUE CAZA (visto en pantalla el 12-08-2026): este fixture inventaba sus
  // propios ids («season-triatlon-2026») mientras `useSeasonListQuery` sirve los reales
  // («sample-1»…). Con ids que no casan, TODO lo que cuelga del id falla a la vez y en
  // silencio: la matriz de «Quién ve qué» pinta la MISMA temporada como dos secciones
  // separadas, el modal de «Dar acceso» ofrece temporadas que la persona ya tiene (la
  // exclusión compara ids), y el 409 del servidor nunca salta (compara ids también).
  // Un id inventado en un fixture es una mentira que compila.
  it('cada seasonId de un grant existe en season-list.json, con su MISMO nombre', () => {
    const reales = new Map(seasonListFx.seasons.map((s) => [s.id, s.name]));
    for (const coach of MyCoachesResponseSchema.parse(myCoachesFx).coaches) {
      for (const grant of coach.grants) {
        if (grant.target.kind !== 'season') continue;
        expect(
          reales.has(grant.target.seasonId ?? ''),
          `${coach.name}: grant «${grant.id}» apunta a la temporada inexistente «${grant.target.seasonId}»`,
        ).toBe(true);
        expect(
          grant.target.seasonName,
          `${coach.name}: grant «${grant.id}» dice llamarse distinto que la temporada real`,
        ).toBe(reales.get(grant.target.seasonId ?? ''));
      }
    }
  });

  // El MISMO freno para el registro de actividad. Se quedó corto la primera vez: cubrí
  // los grants y a la hora reincidió el fixture VECINO — person-activity.json llevaba los
  // mismos ids inventados, así que «Anotó Movilidad de cadera» no podía decir en qué
  // temporada. La clase es «fixture que nombra una temporada», no «fixture de grants».
  it('cada seasonId del registro de actividad existe en season-list.json, con su nombre', () => {
    const reales = new Map(seasonListFx.seasons.map((s) => [s.id, s.name]));
    for (const [who, payload] of Object.entries(
      personActivityFx as Record<string, { entries: Array<Record<string, unknown>> }>,
    )) {
      for (const entry of payload.entries) {
        const seasonId = entry.seasonId as string | null;
        if (seasonId === null) {
          // Una lectura global puede no colgar de temporada; un CAMBIO, no. Un cambio
          // sin «dónde» es la mentira que esta pantalla pagó: se ve QUÉ tocó y no DÓNDE.
          expect(
            entry.action,
            `${who}: «${entry.action}» es un cambio y no dice en qué temporada pasó`,
          ).toBe('access.read');
          continue;
        }
        expect(
          reales.has(seasonId),
          `${who}: entrada «${entry.id}» apunta a la temporada inexistente «${seasonId}»`,
        ).toBe(true);
        expect(entry.seasonName, `${who}: entrada «${entry.id}» con nombre descuadrado`).toBe(
          reales.get(seasonId),
        );
      }
    }
  });
});
