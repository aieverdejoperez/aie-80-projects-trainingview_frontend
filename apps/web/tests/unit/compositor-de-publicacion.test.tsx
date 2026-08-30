// Escribir en el muro — Figma S2 (`19140:7458`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// El muro se podía leer, dar like y comentar… y NO SE PODÍA ESCRIBIR EN ÉL. No había
// contrato, ni handler, ni botón: en toda la interfaz no existía un solo camino para
// publicar. La pantalla núcleo de social era de sólo lectura, y eso no lo caza ninguna
// puerta — no hay nada roto que compile mal cuando falta una función entera.
//
// ─────────────────────────────────────────────────────────────────────────────
// Y LO QUE ESTA PRUEBA VIGILA DE VERDAD
//
// Que no se pinte lo que el backend no guarda. El Figma dibuja fotos, cuatro niveles de
// visibilidad, cuatro conmutadores de qué se enseña, cuatro destinos, etiquetas y «momento
// de 12 h». `CreatePostRequest` acepta `AuthorId` y `Content`. Un conmutador de privacidad
// que se mueve y no guarda nada es peor que no tenerlo: quien lo usa cree haber elegido
// quién ve su salida.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CompositorDePublicacion } from '@/features/feed/components/compositor-de-publicacion';

function pintar(props: Partial<Parameters<typeof CompositorDePublicacion>[0]> = {}) {
  const onPublicar = vi.fn();
  const r = render(
    <CompositorDePublicacion
      iniciales="TU"
      publicando={false}
      error={false}
      onPublicar={onPublicar}
      {...props}
    />,
  );
  return { ...r, onPublicar };
}

const campo = () => screen.getByLabelText(/escribe una publicación/i);
const boton = () => screen.getByRole('button', { name: /publicar/i });

/**
 * El compositor está CERRADO hasta que se enfoca (29-08-2026): en el muro ocupaba 170 px
 * para un campo vacío y el nodo S1 ni siquiera lo dibuja. Cerrado no tiene botón, así que
 * las pruebas de «no se puede publicar» tienen que abrirlo primero — que es exactamente el
 * gesto que hace una persona.
 *
 * La invariante NO cambia: sigue sin poder publicarse nada vacío. Lo que cambia es por
 * dónde se llega al botón.
 */
function abrir() {
  fireEvent.focus(campo());
}

describe('compositor · publicar en el muro', () => {
  it('CERRADO no hay boton de publicar: no ocupa sitio hasta que hace falta', () => {
    // El compositor del muro estaba siempre abierto y se comia el mejor sitio de la
    // pagina. Cerrado es una linea; se abre al enfocarlo.
    pintar();
    expect(screen.queryByRole('button', { name: /publicar/i })).toBeNull();
  });

  it('con el campo vacío no se puede publicar', () => {
    pintar();
    abrir();
    expect(boton()).toBeDisabled();
  });

  it('con sólo espacios TAMPOCO', () => {
    // El caso que se escapa siempre: `value.length > 0` da verdadero con «   », y se
    // publica una fila en blanco en el muro de todo el mundo.
    pintar();
    abrir();
    fireEvent.change(campo(), { target: { value: '     ' } });
    expect(boton()).toBeDisabled();
  });

  it('con texto se habilita y publica el texto RECORTADO', () => {
    const { onPublicar } = pintar();
    fireEvent.change(campo(), {
      target: { value: '  Rodaje suave por el paseo  ' },
    });

    expect(boton()).not.toBeDisabled();
    fireEvent.click(boton());
    expect(onPublicar).toHaveBeenCalledWith('Rodaje suave por el paseo');
  });

  it('el campo se vacía tras publicar', () => {
    pintar();
    fireEvent.change(campo(), { target: { value: 'Piernas nuevas' } });
    fireEvent.click(boton());

    expect((campo() as HTMLTextAreaElement).value).toBe('');
  });

  it('mientras publica no se puede volver a pulsar', () => {
    pintar({ publicando: true });
    // El rótulo cambia a «Publicando…», que NO casa con /publicar/i: se busca por el
    // rótulo real. Que el texto cambie es parte de lo que se comprueba — un botón que no
    // dice que está trabajando invita a pulsarlo otra vez.
    const enVuelo = screen.getByRole('button', { name: /publicando/i });
    expect(enVuelo).toBeDisabled();
    expect(campo()).toBeDisabled();
  });

  it('si falla, lo dice — y no en silencio', () => {
    pintar({ error: true });
    expect(screen.getByRole('alert').textContent).toMatch(/no se ha podido publicar/i);
  });

  it('el contador aparece SÓLO cerca del límite', () => {
    const { container } = pintar();
    fireEvent.change(campo(), { target: { value: 'a'.repeat(10) } });
    expect(container.textContent).not.toContain('/ 500');

    fireEvent.change(campo(), { target: { value: 'a'.repeat(430) } });
    expect(container.textContent).toContain('430 / 500');
  });

  it('NO pinta ningún control que el backend no guarde', () => {
    // El control que de verdad importa. Si alguien añade el conmutador de privacidad del
    // Figma sobre un backend que sólo acepta `Content`, esto se pone rojo.
    const { container } = pintar();

    expect(container.querySelector('input[type="file"]')).toBeNull();
    expect(container.querySelector('input[type="checkbox"]')).toBeNull();
    expect(container.querySelector('[role="switch"]')).toBeNull();
    for (const promesa of [
      'Solo mis seguidores',
      'Solo mi club',
      'Todo el mundo',
      'Etiquetar',
      'momento de 12',
    ]) {
      expect(container.textContent).not.toContain(promesa);
    }
  });

  it('dice en voz alta lo que todavía no se puede hacer', () => {
    // La otra mitad del caso anterior: no basta con no pintarlo, hay que decirlo. Sin este
    // caso, «no pinta controles» se cumpliría también con una caja de texto pelada que no
    // explica nada.
    const { container } = pintar();
    expect(container.textContent).toMatch(/sólo se publica el texto/i);
  });
});
