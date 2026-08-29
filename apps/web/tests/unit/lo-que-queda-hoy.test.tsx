// «Lo que te queda hoy»: lo que la tarjeta principal NO enseña.
//
// ─────────────────────────────────────────────────────────────────────────────
// ERA UNA BANDA QUE REPETÍA LO QUE YA ESTABA DOS VECES MÁS ARRIBA
//
// Ocupaba una fila entera del inicio con un bloque lima que decía «Ago 29 · Sábado» y, al
// lado, las sesiones del día. Medido en pantalla el 29-08-2026: con una sola sesión, el DÍA
// salía TRES veces —en el saludo, en ese bloque y en el chip de la tarjeta— y la SESIÓN
// dos, porque `todaySession` es exactamente `todayActivities[0]`, la misma que la banda
// pintaba la primera.
//
// Y no está en el nodo del inicio (`19681:28040`): su cuerpo es hero, siku, dispositivos,
// indicadores, rejilla y banda inferior. Agenda del día no hay.
//
// No se borró porque sí aporta algo que no está en ningún otro sitio: con más de una sesión,
// la tarjeta principal sólo enseña la primera y las demás no aparecerían. Así que se queda
// con eso y nada más.
//
// El test vive en `tests/unit/` porque el `include` de vitest no cubre `components/**` — y
// este componente está en `features/`, pero su prueba necesita el mismo entorno de DOM.

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/sports-catalog/use-sports-catalog', () => ({
  useSportsQuery: () => ({ data: [] }),
  useSportDisciplinesQuery: () => ({ data: [] }),
}));

import { TodayScheduleCard } from '@/features/home/components/inicio/today-schedule-card';

const sesion = (id: string, title: string, timeLabel: string) => ({
  id,
  title,
  timeLabel,
  color: 'var(--color-primary)',
  sport: undefined,
});

/**
 * El componente pide `HomeViewProps` entero y sólo lee `todaySchedule`. Se construye con el
 * tipo de verdad en vez de taparlo con un `as any`: un `any` en la puerta de una prueba es
 * la puerta por la que entra que la prueba deje de comprobar el tipo.
 */
type Props = Parameters<typeof TodayScheduleCard>[0];
type Panel = NonNullable<Props['dashboard']>;

const pinta = (schedule: ReturnType<typeof sesion>[]) =>
  render(
    <TodayScheduleCard
      dashboard={{ todaySchedule: schedule, referenceDate: '2026-08-29' } as unknown as Panel}
      loading={false}
      onNewSession={vi.fn()}
      onStartSession={vi.fn()}
    />,
  );

describe('«Lo que te queda hoy»', () => {
  it('con UNA sola sesión no se pinta: ya está en la tarjeta principal', () => {
    const { container } = pinta([sesion('a', 'Técnica de brazada', '09:00 - 09:45')]);
    expect(container.firstChild).toBeNull();
  });

  it('CONTROL · con DOS sesiones sí se pinta, y con la segunda', () => {
    // Es la que importa: sin este caso, un componente que devolviera siempre `null` pasaría
    // la prueba anterior y la pieza no se vería nunca — que es como estuvo la mitad del
    // inicio hasta esta semana.
    pinta([
      sesion('a', 'Técnica de brazada', '09:00 - 09:45'),
      sesion('b', 'Series de fuerza', '20:30 - 21:20'),
    ]);
    expect(screen.getByText('Series de fuerza')).toBeTruthy();
    // Y la primera NO se repite: ésa es la de la tarjeta principal.
    expect(screen.queryByText('Técnica de brazada')).toBeNull();
  });

  it('con tres, salen las dos que no son la principal', () => {
    pinta([
      sesion('a', 'Técnica de brazada', '09:00'),
      sesion('b', 'Series de fuerza', '18:30'),
      sesion('c', 'Rodaje suave', '20:00'),
    ]);
    expect(screen.getByText('Series de fuerza')).toBeTruthy();
    expect(screen.getByText('Rodaje suave')).toBeTruthy();
    expect(screen.queryByText('Técnica de brazada')).toBeNull();
  });

  it('CONTROL · la fecha ya NO se pinta aquí: está en el saludo', () => {
    // El día salía tres veces en la misma pantalla. Si alguien devuelve el bloque de la
    // fecha, esto se pone rojo.
    const { container } = pinta([
      sesion('a', 'Técnica de brazada', '09:00'),
      sesion('b', 'Series de fuerza', '18:30'),
    ]);
    const texto = container.textContent ?? '';
    expect(texto).not.toMatch(/Ago|agosto|Sábado/);
  });

  it('sin sesiones no se pinta nada', () => {
    expect(pinta([]).container.firstChild).toBeNull();
  });
});
