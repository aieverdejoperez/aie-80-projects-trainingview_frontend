// El muro — las publicaciones, medidas donde se ven.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ VIGILA ESTA PRUEBA, Y POR QUÉ CADA COSA
//
// La tarjeta anterior era la v0 «estructura antes de mockup» y arrastraba cuatro fallos
// que ninguna puerta podía cazar, porque los cuatro compilan y pasan el esquema:
//
//   1. Los rótulos de las acciones estaban EN INGLÉS —«Fist bumps», «Comments»— en una
//      aplicación en español. Ningún tipo, ningún lint y ningún contrato miran el texto
//      que lee una persona.
//   2. La fecha se pintaba con `toLocaleDateString()`: «27/8/2026». En un muro social lo
//      que importa no es el día, es si acaba de pasar. El Figma fecha en relativo.
//   3. Los nombres de icono son `string` para `Icon`, así que un nombre inventado cae a
//      un cuadrado gris sin que salte nada. Ya pasó en el panel de inicio con `'watch'`
//      y `'share-2'`; aquí `'alert'` tampoco existía —el real es `'alert-triangle'`— y
//      lo cazó esta prueba antes de subirlo.
//   4. La prueba social se escribía sin mirar los casos con UN dato. «A ti y a 0 más os
//      gusta» es la frase que delata que nadie miró el estado con una sola reacción.
//
// Y vigila lo que se decidió NO pintar, que es la parte que se pierde: el contrato no
// trae desnivel, ni zonas, ni fotos, así que la tarjeta enseña DOS métricas. Si alguien
// añade una tercera inventada, este fichero se pone rojo.

import { describe, expect, it, vi } from 'vitest';

import { ICON_MAP } from '@/components/ui/icon';
import type { FeedItem } from '@/features/feed/api/contracts/feed.contract';
import { FeedItemSchema } from '@/features/feed/api/contracts/feed.contract';
import { WorkoutPostCard } from '@/features/feed/components/workout-post-card';
import { hace } from '@/shared/utils/hace';

import { renderWithProviders } from '../shared/render';

const AHORA = new Date('2026-08-27T12:00:00Z');

/** Se pasa por el esquema a propósito: el `.parse()` es el borde real de la pantalla. */
function publicacion(parcial: Partial<FeedItem> = {}): FeedItem {
  return FeedItemSchema.parse({
    id: 'p1',
    author: { id: 'a1', name: 'Laura Pons', avatarUrl: null },
    kind: 'activity',
    text: 'Vueltas al circuito antes del café',
    activitySummary: {
      sport: 'Ciclismo',
      distanceM: 61200,
      durationMin: 148,
      date: '2026-08-27',
    },
    createdAtUtc: '2026-08-27T10:00:00Z',
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    ...parcial,
  });
}

function pintar(item: FeedItem) {
  return renderWithProviders(
    <WorkoutPostCard
      item={item}
      liking={false}
      comentariosAbiertos={false}
      onLike={vi.fn()}
      onComment={vi.fn()}
    />,
  );
}

describe('muro · la publicación', () => {
  it('las acciones están en español, no en inglés', () => {
    const { container } = pintar(publicacion());
    const texto = container.textContent ?? '';

    expect(texto).toContain('Dar ánimos');
    expect(texto).toContain('Comentar');
    // Los dos rótulos que había antes. Si vuelven, esto se pone rojo.
    expect(texto).not.toContain('Fist bumps');
    expect(texto).not.toContain('Comments');
  });

  it('un logro se llama «Felicitar», una actividad «Dar ánimos»', () => {
    // Es el mismo endpoint (`POST feed/:id/like`), pero felicitar un logro y animar un
    // entreno no se dicen igual. El Figma los distingue y la tarjeta también.
    const logro = pintar(publicacion({ kind: 'achievement', activitySummary: null }));
    expect(logro.container.textContent).toContain('Felicitar');
    expect(logro.container.textContent).not.toContain('Dar ánimos');
  });

  it('la fecha es relativa, no un «27/8/2026»', () => {
    const { container } = pintar(publicacion());
    const texto = container.textContent ?? '';

    expect(texto).toMatch(/hace \d+ (min|h|d)|ahora mismo/);
    // La forma exacta que emitía `toLocaleDateString()` en es-ES.
    expect(texto).not.toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
  });

  it('pinta DOS métricas: las que el contrato trae de verdad', () => {
    const { container } = pintar(publicacion());
    const rotulos = [...container.querySelectorAll('dt')].map((n) => n.textContent);

    expect(rotulos).toEqual(['Distancia', 'Tiempo']);
    // Desnivel NO está en `FeedActivitySummarySchema`. Si aparece, es inventado.
    expect(container.textContent).not.toContain('Desnivel');
  });

  it('61.200 m se leen como «61,2 km» y 148 min como «2:28»', () => {
    const { container } = pintar(publicacion());
    const texto = container.textContent ?? '';

    expect(texto).toContain('61,2');
    expect(texto).toContain('2:28');
    // 148 minutos crudos era lo que se pintaba antes.
    expect(texto).not.toContain('148');
  });

  it('con UNA sola reacción tuya no dice «y 0 más»', () => {
    const { container } = pintar(publicacion({ likeCount: 1, likedByMe: true }));
    const texto = container.textContent ?? '';

    expect(texto).toContain('Le has dado ánimos');
    expect(texto).not.toContain('0 más');
    expect(texto).not.toContain('0 personas');
  });

  it('sin reacciones ni comentarios no pinta la línea de prueba social', () => {
    const { container } = pintar(publicacion({ likeCount: 0, commentCount: 0 }));
    // «0 personas le han dado ánimos» sería peor que no decir nada.
    expect(container.textContent).not.toContain('0 ');
  });

  it('el botón de ánimos dice si ya has reaccionado (aria-pressed)', () => {
    const sin = pintar(publicacion({ likedByMe: false }));
    expect(sin.container.querySelector('[aria-pressed="true"]')).toBeNull();

    const con = pintar(publicacion({ likeCount: 3, likedByMe: true }));
    expect(con.container.querySelector('[aria-pressed="true"]')).not.toBeNull();
  });

  it('todos los iconos que usa el muro existen en ICON_MAP', () => {
    // El mismo agujero que en el panel de inicio: `Icon` acepta `string`, así que un
    // nombre inventado no rompe nada — solo pinta un cuadrado vacío.
    const usados = ['users', 'alert-triangle', 'trophy', 'flame', 'message', 'profile', 'star'];

    expect(usados.length).toBeGreaterThan(0);
    for (const nombre of usados) {
      expect(Object.keys(ICON_MAP), `icono inexistente: "${nombre}"`).toContain(nombre);
    }
  });
});

describe('hace() · tiempo relativo', () => {
  it('traduce cada tramo', () => {
    expect(hace('2026-08-27T11:59:30Z', AHORA)).toBe('ahora mismo');
    expect(hace('2026-08-27T11:48:00Z', AHORA)).toBe('hace 12 min');
    expect(hace('2026-08-27T10:00:00Z', AHORA)).toBe('hace 2 h');
    expect(hace('2026-08-24T12:00:00Z', AHORA)).toBe('hace 3 d');
  });

  it('pasada una semana vuelve a la fecha corta', () => {
    expect(hace('2026-08-01T12:00:00Z', AHORA)).toMatch(/1 ago/);
  });

  it('una fecha ilegible o ausente no pinta «Invalid Date»', () => {
    // Es lo que haría el formateador nativo, y es lo que se vería en pantalla.
    expect(hace(null, AHORA)).toBe('');
    expect(hace(undefined, AHORA)).toBe('');
    expect(hace('no-es-una-fecha', AHORA)).toBe('');
  });

  it('un reloj adelantado en el servidor no produce «hace -3 h»', () => {
    // Delta negativo: la publicación dice ser del futuro. Se trata como recién hecha.
    expect(hace('2026-08-27T15:00:00Z', AHORA)).toBe('ahora mismo');
  });
});
