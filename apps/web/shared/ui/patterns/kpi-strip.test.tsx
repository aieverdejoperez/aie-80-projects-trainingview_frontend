// La banda de indicadores: que los pies queden a la misma altura.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO
//
// El filete de progreso sólo se pintaba en las celdas que traen `progressPct`, y cada celda
// decide sola. Una celda no sabe si sus hermanas lo llevan, así que las que no lo llevaban
// subían su pie los 3 px del filete y la fila de pies quedaba en zigzag.
//
// Medido en el inicio: «Periodo actual» —el único indicador sin objetivo contra el que
// medir— quedaba más alto que «Cumplimiento · 78 %» y «Récord 34 días · 68 %».
//
// El arreglo es reservar el hueco, NO pintar una barra a cero: un filete vacío no dice «no
// hay meta», dice «vas por cero».

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { KpiStrip } from './kpi-strip';

const CON_BARRA = {
  key: 'a',
  label: 'Con meta',
  value: '14/18',
  progressPct: 78,
  hint: 'Cumplimiento',
};
const SIN_BARRA = {
  key: 'b',
  label: 'Sin meta',
  value: '12h 43m',
  hint: 'Periodo actual',
};

/** Los carriles de una celda: el que se pinta lleva fondo, el reservado no. */
function carriles(celda: Element) {
  return [...celda.querySelectorAll('div')].filter((d) => d.className.includes('h-[2px]'));
}

function celdas(container: HTMLElement) {
  const banda = container.querySelector('section');
  return [...(banda?.firstElementChild?.children ?? [])];
}

describe('KpiStrip', () => {
  it('una celda SIN barra reserva su carril cuando otra sí la lleva', () => {
    const { container } = render(
      <KpiStrip ariaLabel="Indicadores" items={[CON_BARRA, SIN_BARRA]} />,
    );
    const [conMeta, sinMeta] = celdas(container);

    // Las dos ocupan el mismo carril de 2 px…
    expect(carriles(conMeta as Element)).toHaveLength(1);
    expect(carriles(sinMeta as Element)).toHaveLength(1);
    // …pero sólo una lo pinta: la reservada no lleva raíl ni relleno.
    expect(carriles(conMeta as Element)[0]?.className).toContain(
      'bg-[color:var(--color-surface-inset)]',
    );
    expect(carriles(sinMeta as Element)[0]?.className).not.toContain('bg-');
    expect((sinMeta as Element).querySelector('div[style*="width"]')).toBeNull();
  });

  it('CONTROL · si NINGUNA lleva barra, no se reserva nada', () => {
    // Sin esto, reservar el carril siempre pasaría la prueba anterior, y una banda sin
    // ninguna meta cargaría con 3 px de aire que no significan nada.
    const { container } = render(
      <KpiStrip ariaLabel="Indicadores" items={[SIN_BARRA, { ...SIN_BARRA, key: 'c' }]} />,
    );
    for (const c of celdas(container)) expect(carriles(c as Element)).toHaveLength(0);
  });

  it('el relleno se topa entre 0 y 100', () => {
    const { container } = render(
      <KpiStrip
        ariaLabel="Indicadores"
        items={[
          { ...CON_BARRA, key: 'x', progressPct: 140 },
          { ...CON_BARRA, key: 'y', progressPct: -20 },
        ]}
      />,
    );
    const anchos = [...container.querySelectorAll('div[style*="width"]')].map(
      (d) => (d as HTMLElement).style.width,
    );
    expect(anchos).toEqual(['100%', '0%']);
  });

  it('sin indicadores no se pinta banda vacía', () => {
    const { container } = render(<KpiStrip ariaLabel="Indicadores" items={[]} />);
    expect(container.querySelector('section')).toBeNull();
  });
});
