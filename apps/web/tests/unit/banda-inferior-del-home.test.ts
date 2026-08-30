// Las dos piezas nuevas de la banda inferior del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA, Y POR QUÉ AQUÍ
//
// «Próximo evento» y «Comunidad» estaban construidas y NUNCA enseñaron nada: el mapper del
// dashboard escribe `nextEvent: null` y `community: null` a pelo porque el DTO del home no
// manda ni quedadas ni retos ni clubes. El empalme vive en `components/home/`, la capa de
// composición, porque B1 prohíbe que `features/home` importe de `features/social-training`.
//
// Y vive en `tests/unit/` y no al lado del fichero porque `vitest.config.mts` NO incluye
// `components/**`: una prueba puesta ahí no se ejecutaría nunca y saldría verde por
// ausencia. Mismo sitio que `tests/unit/rendimiento-del-home.test.ts`.
//
// Cada bloque lleva su CONTROL: un caso que tiene que dar lo contrario. Sin él, una prueba
// que no ejecuta nada pasa igual.

import { describe, expect, it } from 'vitest';

import { comunidadDelInicio } from '@/components/home/comunidad-del-home';
import { proximaQuedadaDelInicio } from '@/components/home/proxima-quedada-del-home';
import type { TrainingChallenge } from '@/features/social-training/challenges';
import type { TrainingEvent } from '@/features/social-training/events';
import type { TrainingGroup } from '@/features/social-training/groups';

const AHORA = new Date('2026-08-29T10:00:00Z');

function quedada(p: Partial<TrainingEvent> & { id: string; startAtUtc: string }): TrainingEvent {
  return {
    name: 'Salida larga',
    sport: 'cycling',
    location: 'Palma',
    attendeeCount: 9,
    attending: false,
    type: 'ride',
    ...p,
  } as TrainingEvent;
}

function reto(p: Partial<TrainingChallenge> & { id: string }): TrainingChallenge {
  return {
    name: 'Reto',
    metric: 'distance',
    goal: 100,
    unit: 'km',
    participantCount: 10,
    joined: true,
    startAtUtc: '2026-08-01T00:00:00Z',
    endAtUtc: '2026-09-30T00:00:00Z',
    progress: 50,
    ...p,
  } as TrainingChallenge;
}

function grupo(p: Partial<TrainingGroup> & { id: string }): TrainingGroup {
  return { name: 'Club', sport: 'cycling', memberCount: 20, isMember: true, ...p } as TrainingGroup;
}

describe('proximaQuedadaDelInicio', () => {
  it('elige la más próxima de las que NO han pasado', () => {
    const r = proximaQuedadaDelInicio(
      [
        quedada({ id: 'lejana', startAtUtc: '2026-12-01T08:00:00Z', name: 'Diciembre' }),
        quedada({ id: 'cercana', startAtUtc: '2026-09-05T08:00:00Z', name: 'Septiembre' }),
      ],
      AHORA,
    );
    expect(r?.title).toBe('Septiembre');
    expect(r?.day).toBe('5');
  });

  it('CONTROL · una quedada PASADA no se enseña como próxima', () => {
    // Es la mitad que importa: enseñar en el panel de hoy una quedada de la semana pasada
    // es peor que no enseñar nada. Si el filtro de futuro desaparece, esto se pone rojo.
    const r = proximaQuedadaDelInicio(
      [quedada({ id: 'ayer', startAtUtc: '2026-08-28T08:00:00Z', name: 'Ayer' })],
      AHORA,
    );
    expect(r).toBeUndefined();
  });

  it('NO inventa caras: la pila de inscritos va vacía porque no hay lista de quiénes', () => {
    const r = proximaQuedadaDelInicio(
      [quedada({ id: 'x', startAtUtc: '2026-09-05T08:00:00Z', attendeeCount: 1820 })],
      AHORA,
    );
    expect(r?.attendees).toEqual([]);
    // Sin separador: en español un número de CUATRO cifras no lo lleva. Lo escribí con
    // punto y la prueba se puso roja de verdad — el fallo era mío, no del código.
    expect(r?.attendeesLabel).toBe('1820 apuntados');
  });

  it('a partir de cinco cifras sí agrupa, y en singular no dice «1 apuntados»', () => {
    const muchos = proximaQuedadaDelInicio(
      [quedada({ id: 'x', startAtUtc: '2026-09-05T08:00:00Z', attendeeCount: 12400 })],
      AHORA,
    );
    const uno = proximaQuedadaDelInicio(
      [quedada({ id: 'y', startAtUtc: '2026-09-05T08:00:00Z', attendeeCount: 1 })],
      AHORA,
    );
    const nadie = proximaQuedadaDelInicio(
      [quedada({ id: 'z', startAtUtc: '2026-09-05T08:00:00Z', attendeeCount: 0 })],
      AHORA,
    );
    expect(muchos?.attendeesLabel).toBe('12.400 apuntados');
    expect(uno?.attendeesLabel).toBe('1 apuntado');
    expect(nadie?.attendeesLabel).toBe('Nadie apuntado todavía');
  });

  it('una quedada SIN sitio no escribe «null» en el hueco del lugar', () => {
    const r = proximaQuedadaDelInicio(
      [quedada({ id: 'x', startAtUtc: '2026-09-05T08:00:00Z', location: null })],
      AHORA,
    );
    expect(r?.location).toBe('');
  });

  it('sólo etiqueta a quien YA está apuntado', () => {
    const dentro = proximaQuedadaDelInicio(
      [quedada({ id: 'a', startAtUtc: '2026-09-05T08:00:00Z', attending: true })],
      AHORA,
    );
    const fuera = proximaQuedadaDelInicio(
      [quedada({ id: 'b', startAtUtc: '2026-09-05T08:00:00Z', attending: false })],
      AHORA,
    );
    expect(dentro?.statusLabel).toBe('Ya estás apuntado');
    expect(fuera?.statusLabel).toBeNull();
  });
});

describe('comunidadDelInicio', () => {
  it('elige el reto MÍO con más avance', () => {
    const r = comunidadDelInicio(
      [
        reto({ id: 'flojo', name: 'Flojo', goal: 100, progress: 10 }),
        reto({ id: 'fuerte', name: 'Fuerte', goal: 100, progress: 80 }),
      ],
      [grupo({ id: 'g' })],
    );
    expect(r?.challengeTitle).toBe('Fuerte');
    expect(r?.progressPct).toBe(80);
  });

  it('CONTROL · un reto en el que NO participo no sale, aunque vaya más avanzado', () => {
    // Sin esto, la tarjeta del inicio contaría el catálogo en vez de lo mío.
    const r = comunidadDelInicio(
      [reto({ id: 'ajeno', name: 'Ajeno', joined: false, progress: 99 })],
      [grupo({ id: 'g' })],
    );
    expect(r).toBeUndefined();
  });

  it('un objetivo superado NO pinta una barra de más del 100 %', () => {
    const r = comunidadDelInicio([reto({ id: 'x', goal: 100, progress: 130 })], []);
    expect(r?.progressPct).toBe(100);
  });

  it('sin club, la fila del club se queda vacía en vez de rotular a uno cualquiera', () => {
    const conClub = comunidadDelInicio(
      [reto({ id: 'x' })],
      [grupo({ id: 'mio', name: 'Trail Runners', memberCount: 248, isMember: true })],
    );
    const sinClub = comunidadDelInicio(
      [reto({ id: 'x' })],
      [grupo({ id: 'ajeno', name: 'Otro club', isMember: false })],
    );
    expect(conClub?.clubValue).toBe('Trail Runners · 248 miembros');
    expect(sinClub?.clubLabel).toBe('');
    expect(sinClub?.clubValue).toBe('');
  });

  it('un reto con objetivo 0 no revienta ni divide por cero', () => {
    const r = comunidadDelInicio([reto({ id: 'x', goal: 0, progress: 5 })], []);
    expect(r?.progressPct).toBe(0);
  });
});
