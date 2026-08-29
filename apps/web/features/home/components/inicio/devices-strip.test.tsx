// La tira de dispositivos del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA, Y POR QUÉ AHORA
//
// Este fichero NO tenía ninguna, y sus propios comentarios registran dos fallos reales ya
// corregidos y sin red que los sujete:
//
//   1. `syncLabel` se pintaba EN CRUDO y el mapper manda un ISO: en la tira salía escrito
//      `2026-08-27T17:43:13.727Z`.
//   2. `provider` viene en minúsculas del backend —«garmin», «strava»— y es un
//      identificador, no un nombre propio; salía tal cual junto a rótulos capitalizados.
//
// Los dos son de la clase que vuelve sola en cuanto alguien toque la línea, y los dos se ven
// en pantalla. Aquí se prueban donde se ven.
//
// Lo que NO se prueba aquí, a propósito: los tamaños del nodo (pastilla de 31 px, punto de
// 7). jsdom no calcula disposición, así que un test sobre eso sólo podría mirar la CADENA de
// clases — o sea, la FORMA del arreglo, que pasa verde con el fallo vivo. Eso se verifica
// midiendo en pantalla, y así consta en el PR.

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { HomeDevice } from '@/features/home/components/home-view-props';
import { DevicesStrip } from '@/features/home/components/inicio/devices-strip';

function dispositivo(p: Partial<HomeDevice> & { id: string }): HomeDevice {
  return {
    name: 'garmin',
    icon: 'watch',
    connected: true,
    detail: 'Reloj',
    ...p,
  } as HomeDevice;
}

describe('DevicesStrip', () => {
  it('capitaliza el `provider`, que viene en minúsculas del backend', () => {
    render(<DevicesStrip devices={[dispositivo({ id: '1', name: 'garmin' })]} />);
    expect(screen.getByText('Garmin')).toBeTruthy();
    expect(screen.queryByText('garmin')).toBeNull();
  });

  it('CONTROL · la fecha de sincronización se pinta LEGIBLE, nunca el ISO en crudo', () => {
    // Es la mitad que de verdad importa: aquí se pintaba `syncLabel` tal cual y en la
    // tira salía «2026-08-27T17:43:13.727Z». Si alguien vuelve a quitar el formateo,
    // esto se pone rojo.
    const haceUnRato = new Date(Date.now() - 35 * 60 * 1000).toISOString();
    render(<DevicesStrip devices={[dispositivo({ id: '1' })]} syncLabel={haceUnRato} />);
    const cuerpo = document.body.textContent ?? '';
    expect(cuerpo).not.toContain('T');
    expect(cuerpo).not.toContain('Z');
    expect(cuerpo.toLowerCase()).toContain('min');
  });

  it('sin fecha de sincronización no se inventa ninguna', () => {
    render(<DevicesStrip devices={[dispositivo({ id: '1' })]} />);
    expect((document.body.textContent ?? '').toLowerCase()).not.toContain('sincroniza');
  });

  it('el punto de estado distingue conectado de no conectado', () => {
    // Es el ÚNICO indicador de si el reloj está enviando datos. Se comprueba que los dos
    // estados NO pintan lo mismo, sin atarse al token concreto.
    const { container: conectado } = render(
      <DevicesStrip devices={[dispositivo({ id: '1', connected: true })]} />,
    );
    const { container: suelto } = render(
      <DevicesStrip devices={[dispositivo({ id: '2', connected: false })]} />,
    );
    const punto = (c: HTMLElement) =>
      c.querySelector('[aria-hidden="true"].rounded-full')?.className ?? '';
    expect(punto(conectado)).not.toBe('');
    expect(punto(conectado)).not.toBe(punto(suelto));
  });

  it('sin dispositivos sigue ofreciendo añadir uno', () => {
    // Se consulta DENTRO del contenedor de este render, no en `document`: la limpieza
    // entre casos no está registrada en esta configuración y `screen` ve también lo que
    // montaron los tests anteriores. Lo cazó esta misma prueba al ponerse roja.
    //
    // Y son DOS enlaces, no uno: «Gestionar» está siempre, con dispositivos o sin ellos.
    // Escribí `toBe(1)` y la prueba se puso roja — el fallo era mío. Se afina al enlace
    // que de verdad importa aquí, el de borde discontinuo que invita a añadir el primero.
    const { container } = render(<DevicesStrip devices={[]} />);
    const anadir = container.querySelector('a.border-dashed');
    expect(anadir).not.toBeNull();
    expect(container.querySelectorAll('a').length).toBe(2);
  });
});
