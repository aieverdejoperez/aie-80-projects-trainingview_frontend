// «Primeros pasos»: sólo mientras sean primeros.
//
// ─────────────────────────────────────────────────────────────────────────────
// ESTA TARJETA NO SABÍA NADA DE QUIEN LA MIRA
//
// `completedSteps` era un `useState` que arrancaba vacío y no se rellenaba nunca de ningún
// dato. Decía «0/4 completados» a alguien con el Garmin conectado y un entrenador asignado,
// no desaparecía jamás, y ocupaba el PRIMER bloque del inicio empujando la sesión de hoy
// hacia abajo. La casilla se marcaba con el ratón y al recargar volvía a cero: un
// interruptor que no apagaba nada.
//
// Y no está en el nodo (`19681:28193`): la columna izquierda empieza por «Sesión de hoy».
//
// Al conectarla apareció el motivo de fondo: `dashboard.coach` era `null` FIJO en el mapper
// teniendo `dto.coach` delante — `HomeCoachSchema` llevaba declarado desde siempre y sin
// usar. Sin ese dato, la tarjeta no podía saber si ya tienes entrenador.

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OnboardingCard } from '@/features/home/components/inicio/onboarding-card';

type Props = Parameters<typeof OnboardingCard>[0];
type Panel = NonNullable<Props['dashboard']>;

const panel = (extra: Record<string, unknown>) => extra as unknown as Panel;

const pinta = (dashboard?: Panel) => render(<OnboardingCard isAthlete dashboard={dashboard} />);

describe('«Primeros pasos»', () => {
  it('marca los pasos con lo que el inicio YA sabe', () => {
    pinta(panel({ devices: [{ provider: 'garmin', connected: true }], coach: null }));
    expect(screen.getByText('1/2 completados')).toBeTruthy();
  });

  it('CONTROL · cuando no queda ninguno pendiente, la tarjeta NO se pinta', () => {
    // Es la que importa: sin este caso, una tarjeta que se pintara siempre —que es como
    // estaba— pasaría la prueba anterior.
    const { container } = pinta(
      panel({
        devices: [{ provider: 'garmin', connected: true }],
        coach: { id: 'c1', name: 'Laura Pons', initials: 'LP', online: false, responseTime: '' },
      }),
    );
    expect(container.firstChild).toBeNull();
  });

  it('sin nada hecho, los dos medibles salen pendientes', () => {
    pinta(panel({ devices: [{ provider: 'garmin', connected: false }], coach: null }));
    expect(screen.getByText('0/2 completados')).toBeTruthy();
  });

  it('CONTROL · el contador cuenta los MEDIBLES, no los cuatro pasos', () => {
    // «Configura tu perfil» y «Explora SIKU» no tienen ningún campo del que salir. Un
    // «1/4» que nunca puede llegar a 4 es una barra que no se termina nunca.
    pinta(panel({ devices: [{ provider: 'garmin', connected: true }], coach: null }));
    expect(screen.queryByText(/\/4 completados/)).toBeNull();
    // Y los cuatro pasos siguen listados: no se ocultan, sólo no se cuentan.
    expect(screen.getByText('Configura tu perfil de deportista')).toBeTruthy();
    expect(screen.getByText('Explora SIKU, tu asistente IA')).toBeTruthy();
  });

  it('sin dashboard no se rompe: se comporta como si no hubiera nada hecho', () => {
    pinta(undefined);
    expect(screen.getByText('0/2 completados')).toBeTruthy();
  });

  it('CONTROL · la casilla no es interactiva: refleja el dato, no se pulsa', () => {
    // Se marcaba con el ratón y al recargar volvía a cero — un interruptor que no apagaba
    // nada. Lo que SÍ se puede comprobar desde aquí es que ya no se ofrece como algo
    // pulsable: va `aria-hidden` y no es un `button`. Comprobar el `onclick` NO valdría —
    // React usa delegación de eventos y esa propiedad del DOM es `null` siempre, así que
    // una prueba sobre ella pasaría con el manejador puesto y sin él.
    const { container } = pinta(
      panel({ devices: [{ provider: 'garmin', connected: true }], coach: null }),
    );
    const casillas = [...container.querySelectorAll('div[aria-hidden="true"]')].filter((e) =>
      (e.getAttribute('class') ?? '').includes('rounded-full'),
    );
    expect(casillas.length).toBeGreaterThan(0);
    for (const c of casillas) expect(c.tagName).toBe('DIV');
    // Y ninguna casilla es un botón.
    expect(container.querySelectorAll('button[aria-hidden="true"]')).toHaveLength(0);
  });
});
