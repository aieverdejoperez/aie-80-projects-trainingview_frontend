// A dónde lleva una notificación, y en qué bloque cae.
//
// VIVE EN `tests/unit/` Y NO AL LADO DEL FICHERO, A PROPOSITO: el `include` de
// `vitest.config.mts` cubre `shared/**`, `features/**` y `tests/unit/**`, pero NO
// `components/**`. Una prueba puesta en `components/nav/` no se ejecutaria NUNCA y se
// leeria como verde — que es justo la clase de fallo que este fichero existe para evitar.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// El panel usaba `n.group` —que es el TIPO de notificación— como cabecera de sección, así
// que en pantalla salían títulos que ponían literalmente «team_invitation». Y ninguna fila
// llevaba a ninguna parte. Las dos cosas se ven abriendo el panel y ninguna lanza.
//
// Lo que se comprueba aquí es lo que decide las dos: el mapa de destinos y el reparto por
// fecha. En particular, los dos casos que se equivocan solos:
//
//   · Un tipo DESCONOCIDO tiene que devolver `null`, no una ruta por defecto: llevar una
//     notificación de un tipo que no conoces a una pantalla cualquiera es peor que
//     dejarla quieta.
//   · Un tipo conocido SIN destino (un aviso general del sistema) también devuelve `null`.
//     Son dos casos distintos con el mismo resultado, y por eso van los dos.

import { describe, expect, it } from 'vitest';

import {
  ORDEN_DE_BLOQUES,
  bloqueDeFecha,
  destinoDeNotificacion,
} from '@/components/nav/destino-de-notificacion';

const AHORA = new Date('2026-08-28T15:00:00');

/** Un ISO local para la fecha y hora que se pida. */
function iso(diasAtras: number, hora = 12): string {
  const d = new Date(AHORA);
  d.setDate(d.getDate() - diasAtras);
  d.setHours(hora, 0, 0, 0);
  return d.toISOString();
}

describe('destinoDeNotificacion', () => {
  it('una invitación al equipo lleva a las invitaciones', () => {
    expect(destinoDeNotificacion('team_invitation')).toContain('/invitations');
  });

  it('no le importan mayúsculas ni espacios', () => {
    // El `group` llega del servidor y nadie garantiza cómo viene escrito.
    expect(destinoDeNotificacion('  Team_Invitation ')).toContain('/invitations');
  });

  it('una sesión lleva al CALENDARIO, y no necesita id', () => {
    // No existe ninguna ruta `sessions/[id]` (comprobado en `lib/routes/gen.ts`): la
    // sesión del día se ve en la programación. Por eso este tipo no pide id.
    expect(destinoDeNotificacion('session')).toContain('/programming');
    expect(destinoDeNotificacion('session', null)).toContain('/programming');
  });

  it('un reto lleva a SU detalle, con su id dentro', () => {
    const destino = destinoDeNotificacion('challenge', 'chl-june-200k');
    expect(destino).toContain('/challenges/chl-june-200k');
    // Y sin el marcador sin sustituir, que es el fallo clásico de construir rutas por
    // reemplazo: una URL con «[challengeId]» dentro da un 404.
    expect(destino).not.toContain('[');
  });

  it('CONTROL · un reto SIN id no lleva a ninguna parte', () => {
    // Mandar a la lista de retos a quien pulsa «Club Ciclista Palma ha lanzado un reto» es
    // hacerle buscar a mano lo que la notificación ya sabía. Mejor no ser pulsable.
    expect(destinoDeNotificacion('challenge', null)).toBeNull();
    expect(destinoDeNotificacion('challenge')).toBeNull();
  });

  it('CONTROL · el id NO se usa donde no toca', () => {
    // Si el id se colase en los tipos que no lo llevan, una invitación acabaría apuntando
    // a una ruta con un id de reto pegado.
    expect(destinoDeNotificacion('team_invitation', 'chl-june-200k')).not.toContain(
      'chl-june-200k',
    );
    expect(destinoDeNotificacion('broadcast', 'chl-june-200k')).toBeNull();
  });

  it('CONTROL · un tipo DESCONOCIDO no lleva a ninguna parte', () => {
    // Sin este caso, un mapa con ruta por defecto pasaría el primero y mandaría a la
    // pantalla de invitaciones cualquier notificación futura.
    expect(destinoDeNotificacion('algo_que_no_existe')).toBeNull();
  });

  it('un tipo conocido SIN destino tampoco', () => {
    // Un aviso general del sistema no lleva a ninguna parte, y hacerlo pulsable para
    // que no pase nada es peor que dejarlo quieto.
    expect(destinoDeNotificacion('broadcast')).toBeNull();
  });

  it('sin tipo, nada', () => {
    expect(destinoDeNotificacion(null)).toBeNull();
    expect(destinoDeNotificacion(undefined)).toBeNull();
    expect(destinoDeNotificacion('')).toBeNull();
  });
});

describe('bloqueDeFecha', () => {
  it('reparte en hoy, ayer, esta semana y antes', () => {
    expect(bloqueDeFecha(iso(0), AHORA)).toBe('Hoy');
    expect(bloqueDeFecha(iso(1), AHORA)).toBe('Ayer');
    expect(bloqueDeFecha(iso(3), AHORA)).toBe('Esta semana');
    expect(bloqueDeFecha(iso(20), AHORA)).toBe('Antes');
  });

  it('compara días NATURALES, no horas', () => {
    // A las 15:00, algo de hace 20 horas es de AYER aunque no lleguen a 24 h. Restando
    // milisegundos saldría «Hoy», que es el fallo clásico de este cálculo.
    expect(bloqueDeFecha(iso(1, 19), AHORA)).toBe('Ayer');
    // Y algo de esta misma madrugada es de HOY aunque hayan pasado 14 horas.
    expect(bloqueDeFecha(iso(0, 1), AHORA)).toBe('Hoy');
  });

  it('el día 7 ya es «Antes»', () => {
    expect(bloqueDeFecha(iso(6), AHORA)).toBe('Esta semana');
    expect(bloqueDeFecha(iso(7), AHORA)).toBe('Antes');
  });

  it('una fecha ilegible cae en «Antes», no revienta', () => {
    // `new Date("mañana")` no lanza: devuelve Invalid Date y sus comparaciones son
    // falsas menos las que uno no espera.
    expect(bloqueDeFecha('mañana', AHORA)).toBe('Antes');
    expect(bloqueDeFecha(null, AHORA)).toBe('Antes');
  });

  it('CONTROL · todo lo que devuelve está en el orden declarado', () => {
    // Si `bloqueDeFecha` devolviera una etiqueta que no está en `ORDEN_DE_BLOQUES`, el
    // panel filtraría ese bloque y las notificaciones DESAPARECERÍAN de la lista sin
    // que nada fallase. Es el modo de fallo más silencioso de los dos ficheros.
    const etiquetas = [iso(0), iso(1), iso(3), iso(20), 'mañana'].map((f) =>
      bloqueDeFecha(f, AHORA),
    );
    for (const e of etiquetas) {
      expect(ORDEN_DE_BLOQUES).toContain(e);
    }
  });
});
