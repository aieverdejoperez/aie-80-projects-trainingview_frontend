// El panel «Estructura» de «Sesión de hoy» no reserva 74 px para nada, y no habla inglés.
//
// ─────────────────────────────────────────────────────────────────────────────
// LOS DOS FALLOS QUE LAURENT VIO
//
// 1 · UNA CAJA VACÍA. El contenedor de barras se pintaba SIEMPRE, y `structure` viene `[]`
//     cuando la sesión no trae reparto por zonas (`dashboard.mapper.ts` devuelve `[]` si
//     `plan.zones` está vacío). Resultado: `<div class="h-[74px]" aria-hidden></div>` sin un
//     solo hijo — setenta y cuatro píxeles de aire reservados para un gráfico que no existe.
//
// 2 · «moderate», EN INGLÉS. `structureSublabel` es `plan.intensity`, que es un juego cerrado
//     del dominio (`low | moderate | high | maximal`, `activities.contract.ts:72`) y se
//     pintaba crudo.
//
// Lo que se protege: que NO exista el contenedor cuando no hay nada que dibujar, y que la
// palabra inglesa no llegue nunca a la pantalla. Comprobar «se pinta el aside» pasaría igual
// con la caja vacía.

import { TodaySessionCard } from '@/features/home/components/inicio/today-session-card';
import { renderWithProviders, screen } from '@/tests/shared/render';
import { describe, expect, it } from 'vitest';

function panel(session: Record<string, unknown> | null) {
  return {
    todaySession: session,
  } as never;
}

const BASE = {
  sport: 'swimming',
  sportColor: '#1668B8',
  sportIcon: 'session',
  timeLabel: 'HOY · 11:00',
  title: 'Técnica de brazada',
  planLabel: 'Plan de Coach Laura',
  metrics: [{ label: 'Duración', value: '45 min' }],
  structure: [] as number[],
  structureLabel: '',
  structureSublabel: null as string | null,
  coachInitials: null,
};

/** El contenedor del gráfico, que es lo que reservaba el hueco. */
function cajaDeBarras(c: HTMLElement) {
  return c.querySelector('[aria-hidden="true"].h-\\[74px\\]');
}

describe('el panel Estructura no deja huecos vacíos', () => {
  it('SIN zonas y SIN intensidad, el aside no se pinta', () => {
    const { container } = renderWithProviders(<TodaySessionCard dashboard={panel({ ...BASE })} />);
    expect(container.querySelector('aside')).toBeNull();
    expect(cajaDeBarras(container)).toBeNull();
  });

  // CONTROL: con zonas SÍ tiene que haber gráfico. Sin este caso, devolver `null` siempre
  // pasaría en verde y habríamos «arreglado» la tarjeta borrándole el panel a todo el mundo.
  it('CON zonas se pinta el gráfico de barras (control)', () => {
    const { container } = renderWithProviders(
      <TodaySessionCard dashboard={panel({ ...BASE, structure: [40, 100, 60] })} />,
    );
    expect(container.querySelector('aside')).not.toBeNull();
    expect(cajaDeBarras(container)?.children.length).toBe(3);
  });

  it('SIN zonas pero CON intensidad se pinta el medidor, no una caja vacía', () => {
    const { container } = renderWithProviders(
      <TodaySessionCard dashboard={panel({ ...BASE, structureSublabel: 'moderate' })} />,
    );
    expect(container.querySelector('aside')).not.toBeNull();
    // Cuatro escalones, no cero: el hueco se llena con el dato que SÍ hay.
    expect(cajaDeBarras(container)?.children.length).toBe(4);
  });
});

describe('la intensidad se lee en castellano', () => {
  it('«moderate» sale como «Moderada» y la palabra inglesa NO aparece', () => {
    renderWithProviders(
      <TodaySessionCard dashboard={panel({ ...BASE, structureSublabel: 'moderate' })} />,
    );
    expect(screen.getByText('Moderada')).toBeInTheDocument();
    expect(screen.queryByText('moderate')).toBeNull();
  });

  it('los cuatro valores del dominio tienen traducción', () => {
    for (const [crudo, esperado] of [
      ['low', 'Suave'],
      ['moderate', 'Moderada'],
      ['high', 'Alta'],
      ['maximal', 'Máxima'],
    ] as const) {
      const { unmount } = renderWithProviders(
        <TodaySessionCard dashboard={panel({ ...BASE, structureSublabel: crudo })} />,
      );
      expect(screen.getByText(esperado), crudo).toBeInTheDocument();
      unmount();
    }
  });

  // CONTROL: un valor fuera del juego cerrado tiene que ser un HUECO, no la cadena cruda.
  // Sin este caso, «traducir» con un `?? raw` pasaría en verde y seguiría enseñando inglés.
  it('un valor desconocido no se pinta crudo (control)', () => {
    const { container } = renderWithProviders(
      <TodaySessionCard dashboard={panel({ ...BASE, structureSublabel: 'extreme' })} />,
    );
    expect(screen.queryByText('extreme')).toBeNull();
    // Y sin zonas ni intensidad reconocida, tampoco queda el aside vacío.
    expect(container.querySelector('aside')).toBeNull();
  });
});
