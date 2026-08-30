// «Tengo una temporada y el inicio no la enseña» — el fallo del 30-08-2026.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ VIGILAN ESTAS PRUEBAS
//
// Una temporada nace en `borrador`, el inicio sólo pinta la que está en `activa`, y el
// hueco decía «ábrela y actívala» cuando esa acción NO EXISTÍA en ninguna pantalla. Aquí se
// fija lo contrario: que el caso «tienes una y no está activa» se distingue del caso «no
// tienes ninguna», y que el botón llama de verdad.

import { describe, expect, it, vi } from 'vitest';

import { temporadasActivables } from '@/components/home/temporadas-del-home';
import { TemporadasSinActivar } from '@/features/home/components/inicio/temporadas-sin-activar';

import { fireEvent, renderWithProviders } from '../shared/render';

const TEMPORADAS = [
  { id: 's1', name: 'Planning anual triatlón 2026', status: 'borrador' as const },
  { id: 's2', name: 'Pretemporada 2025', status: 'completada' as const },
  { id: 's3', name: 'Base invierno', status: 'activa' as const },
];

describe('Qué temporadas se pueden activar', () => {
  it('deja fuera la que YA está activa', () => {
    const r = temporadasActivables(TEMPORADAS);
    expect(r.map((t) => t.id)).not.toContain('s3');
  });

  it('las de borrador salen PRIMERO, que son las que se van a activar', () => {
    const r = temporadasActivables(TEMPORADAS);
    expect(r[0]?.id).toBe('s1');
    expect(r[0]?.activable).toBe(true);
  });

  it('una completada se lista pero NO se ofrece activar', () => {
    // Sale para que no desconcierte —«ninguna activa» con dos temporadas en pantalla—,
    // pero reactivar una temporada terminada no se decide desde el inicio.
    const r = temporadasActivables(TEMPORADAS);
    const completada = r.find((t) => t.id === 's2');
    expect(completada?.activable).toBe(false);
    expect(completada?.estado).toBe('completada');
  });

  it('sin temporadas devuelve lista vacía, y ahí el inicio dice otra cosa', () => {
    expect(temporadasActivables([])).toEqual([]);
    expect(temporadasActivables(undefined)).toEqual([]);
  });
});

describe('La tarjeta del inicio', () => {
  const lista = temporadasActivables(TEMPORADAS);

  it('dice CUÁNTAS hay, no un genérico', () => {
    const { container } = renderWithProviders(
      <TemporadasSinActivar temporadas={lista} activandoId={null} />,
    );
    expect(container.textContent).toContain('2 temporadas creadas');
    expect(container.textContent).toContain('Planning anual triatlón 2026');
  });

  it('el botón «Activar» LLAMA, que era justo lo que no pasaba', () => {
    const activar = vi.fn();
    const { getAllByRole } = renderWithProviders(
      <TemporadasSinActivar temporadas={lista} activandoId={null} onActivar={activar} />,
    );
    const botones = getAllByRole('button', { name: 'Activar' });
    // UNO solo: la completada no lo lleva.
    expect(botones).toHaveLength(1);
    fireEvent.click(botones[0] as HTMLElement);
    expect(activar).toHaveBeenCalledWith('s1');
  });
});
