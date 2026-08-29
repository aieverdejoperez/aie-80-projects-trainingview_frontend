// «Esta semana» contra el nodo de Figma `19681:28506`.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// Es la tarjeta que más veces ha vuelto por estar mal, y ninguna de las veces fue un error
// de tipos: las cuatro cosas que fallaban compilaban y no lanzaban.
//
//   · La tercera cifra decía «Carga» y contenía `distanceMeters / 1000` con un « km»
//     detrás. Distancia disfrazada de carga, en una tarjeta cuya razón de ser es leerse de
//     un vistazo. La carga semanal no viaja en el DTO del home; la distancia sí.
//   · El día de HOY llevaba caja gris Y círculo lima. En el Figma la celda del día actual
//     tiene el fondo de la tarjeta (medido sobre el render: #FFFFFF frente al #F6F6F7 de
//     las demás), porque el círculo ya lo marca. Dos énfasis en la misma celda es la
//     mancha que se veía en pantalla.
//   · Las barras de volumen no pintaban nada en los días de cero, así que el gráfico
//     perdía la línea base y las barras quedaban flotando.
//
// El caso de CONTROL de cada bloque es el que tiene que cambiar: un día que NO es hoy con
// sesión SÍ lleva caja, y un día con minutos SÍ es más alto que la línea base. Sin ellos,
// una tarjeta que no pintara ninguna caja ni ninguna barra pasaría las tres primeras.

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { HomeWeek } from '../api/contracts/dashboard.contract';

// Las consultas del catálogo de deportes no son lo que se prueba aquí: sin catálogo la
// tarjeta no pinta pictograma, que es su comportamiento declarado.
vi.mock('@/shared/sports-catalog/use-sports-catalog', () => ({
  useSportsQuery: () => ({ data: [] }),
  useSportDisciplinesQuery: () => ({ data: [] }),
}));

import { WeekCard } from './inicio/week-card';

const LUNES = 24;

function semana(parcial: Partial<HomeWeek> = {}): HomeWeek {
  return {
    days: [0, 1, 2, 3, 4, 5, 6].map((i) => ({
      label: ['L', 'M', 'X', 'J', 'V', 'S', 'D'][i] as string,
      num: LUNES + i,
      today: i === 5, // sábado
      done: i < 5,
      // Con sesión: lunes, miércoles, viernes y el propio sábado.
      sportDisciplineIds: [0, 2, 4, 5].includes(i) ? ['d-1'] : [],
      sportIcon: null,
    })),
    volumeMinutes: [45, 0, 60, 0, 75, 90, 0],
    sessions: '3 / 4',
    time: '4h 30m',
    distance: '54,0 km',
    planPct: 75,
    nextLabel: 'PRÓXIMA · HOY 09:00',
    nextTitle: 'Técnica de brazada · 45 min',
    nextDisciplineId: null,
    trend: null,
    ...parcial,
  } as HomeWeek;
}

/** La celda de un día, por su número. */
function celda(num: number) {
  const tira = document.querySelector('[data-component-id="CMP-HOME-TiraSemana"]');
  const encontrada = [...(tira?.children ?? [])].find((c) =>
    [...c.querySelectorAll('span')].some((s) => s.textContent?.trim() === String(num)),
  );
  if (!encontrada) throw new Error(`no hay celda para el día ${num}`);
  return encontrada as HTMLElement;
}

describe('«Esta semana»', () => {
  it('la tercera cifra dice DISTANCIA, no «Carga»', () => {
    render(<WeekCard week={semana()} />);

    expect(screen.getByText('54,0 km')).toBeTruthy();
    expect(screen.getByText('Distancia')).toBeTruthy();
    // Y no queda rastro del rótulo que mentía.
    expect(screen.queryByText('Carga')).toBeNull();
  });

  it('el día de HOY no lleva caja gris — ya lo marca el círculo lima', () => {
    render(<WeekCard week={semana()} />);

    const hoy = celda(LUNES + 5);
    expect(hoy.className).not.toContain('bg-[color:var(--color-surface-muted)]');

    // El círculo sí está, y con tinta oscura sobre lima.
    const circulo = [...hoy.querySelectorAll('span')].find(
      (s) => s.textContent?.trim() === String(LUNES + 5) && s.className.includes('rounded-full'),
    );
    expect(circulo?.className).toContain('bg-[color:var(--color-primary)]');
    expect(circulo?.className).toContain('text-[var(--color-on-primary)]');
  });

  it('CONTROL · un día con sesión que NO es hoy sí lleva caja', () => {
    // Sin esto, una tarjeta que no pintara NINGUNA caja pasaría la prueba anterior.
    render(<WeekCard week={semana()} />);

    expect(celda(LUNES).className).toContain('bg-[color:var(--color-surface-muted)]');
    // Y uno sin sesión no la lleva.
    expect(celda(LUNES + 1).className).not.toContain('bg-[color:var(--color-surface-muted)]');
  });

  it('las barras de volumen tienen LÍNEA BASE: los días de cero dejan marca', () => {
    const { container } = render(<WeekCard week={semana()} />);
    const barras = [...container.querySelectorAll('span[style*="height"]')];

    expect(barras).toHaveLength(7);
    // Martes, jueves y domingo son cero: se pintan a la altura mínima, no desaparecen.
    for (const i of [1, 3, 6]) {
      expect((barras[i] as HTMLElement).style.height).toBe('6px');
    }
  });

  it('CONTROL · un día con minutos es MÁS ALTO que la línea base', () => {
    // Ésta es la que de verdad importa: con `height: 6px` fijo para todos, la prueba
    // anterior seguiría pasando y el gráfico sería una raya plana.
    const { container } = render(<WeekCard week={semana()} />);
    const barras = [...container.querySelectorAll('span[style*="height"]')];

    // El sábado es el pico (90 min): va al 100 %.
    expect((barras[5] as HTMLElement).style.height).toContain('100%');
    expect((barras[0] as HTMLElement).style.height).not.toBe('6px');
  });

  it('sin nada planificado no se pinta el anillo: 0 % y «no había plan» no son lo mismo', () => {
    render(<WeekCard week={semana({ planPct: null })} />);
    expect(screen.queryByText(/del plan/)).toBeNull();
  });
});
