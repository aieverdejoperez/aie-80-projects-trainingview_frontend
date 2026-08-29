// Perfil público — Figma S4 (`19146:7559`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// La pantalla no tenía ninguna prueba, y tenía DOS fallos que sólo se ven mirándola:
//
//   · Los distintivos pintaban `{badge.icon}` dentro de un `<span>`, y `icon` es un NOMBRE
//     (`"rocket"`, `"trophy"`). En pantalla salía escrita la palabra «rocket» donde
//     tenía que ir un icono. Compila, no lanza, y sólo se ve abriendo la página.
//   · Los deportes salían como `CYCLING` y `RUNNING` —el `code` crudo del catálogo— en una
//     aplicación en español.
//
// Ninguno de los dos es un error de tipos: los dos son un `string` puesto donde tocaba
// otro `string`. Por eso las dos primeras pruebas comprueban lo que se LEE.

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { PublicProfile, PublicProfilePost } from '../api/contracts/public-profile.contract';
import { PublicProfileView } from './public-profile-view';
import type { PublicProfileViewProps } from './public-profile-view-props';

const PERFIL: PublicProfile = {
  handle: 'laura-pons',
  display_name: 'Laura Pons',
  avatar_url: null,
  bio: 'Ciclista de fondo.',
  city: 'Palma de Mallorca',
  country: 'ES',
  followers_count: 214,
  following_count: 128,
  workouts_count: 412,
  is_following: false,
  is_self: false,
  badges: [
    { code: 'early_adopter', label: 'Early adopter', icon: 'rocket' },
    { code: '200_workouts', label: '200 entrenos', icon: 'trophy' },
  ],
  primary_sports: ['cycling', 'running'],
  joined_at: '2026-04-22T08:30:00.000Z',
  visibility: 'public',
};

const POST: PublicProfilePost = {
  id: 'pp-1',
  title: 'Sa Calobra de una tirada',
  sport: 'cycling',
  distance_m: 84000,
  duration_min: 213,
  elevation_m: 1980,
  like_count: 42,
  highlight: 'personal_record',
  date: '2026-08-26T07:00:00+00:00',
};

function props(over: Partial<PublicProfileViewProps> = {}): PublicProfileViewProps {
  return {
    profile: PERFIL,
    loading: false,
    error: false,
    pendingFollow: false,
    onToggleFollow: vi.fn(),
    posts: [POST],
    postsTotal: 87,
    postsLoading: false,
    postsError: false,
    ...over,
  };
}

describe('PublicProfileView · lo que se lee en pantalla', () => {
  it('el distintivo pinta un ICONO, no la palabra «rocket»', () => {
    const { container } = render(<PublicProfileView {...props()} />);

    // `fireEvent`, NO `.click()` a pelo sobre el nodo: un `click()` del DOM no dispara
    // el manejador de React, así que la pestaña no cambiaba y la comprobación de abajo
    // pasaba SIN HABER PINTADO NINGUNA INSIGNIA. Verde sin ejecutar nada.
    fireEvent.click(screen.getByRole('tab', { name: /insignias/i }));

    // Y se afirma que la pestaña se ha abierto de verdad ANTES de mirar el texto: es el
    // control del propio instrumento.
    expect(screen.getByText('Early adopter')).toBeTruthy();

    // Éste es el fallo, tal cual: la palabra del campo `icon` NO puede leerse.
    expect(container.textContent).not.toMatch(/rocket/i);
    expect(container.textContent).not.toMatch(/trophy/i);
    // Y donde iba esa palabra tiene que haber un SVG.
    expect(container.querySelectorAll('svg').length).toBeGreaterThan(0);
  });

  it('los deportes salen TRADUCIDOS, no como `code`', () => {
    const { container } = render(<PublicProfileView {...props()} />);
    expect(container.textContent).not.toMatch(/\bCYCLING\b/);
    expect(container.textContent).not.toMatch(/\bRUNNING\b/);
    expect(container.textContent).toMatch(/Ciclismo/i);
  });

  it('la portada dice dónde está, sacado de ciudad y país', () => {
    const { container } = render(<PublicProfileView {...props()} />);
    expect(container.textContent).toContain('Palma de Mallorca, ES');
  });

  it('CONTROL · sin ciudad no se pinta el chip vacío', () => {
    // Sin este caso, un chip que se pintara SIEMPRE pasaría la prueba de arriba y
    // dejaría una cápsula en blanco flotando sobre la portada.
    const { container } = render(
      <PublicProfileView {...props({ profile: { ...PERFIL, city: null, country: null } })} />,
    );
    expect(container.querySelector('[data-component-id="CMP-S4-Portada"]')?.textContent).toBe('');
  });
});

describe('PublicProfileView · la rejilla de publicaciones', () => {
  it('pinta la baldosa con su título, su deporte y sus métricas', () => {
    render(<PublicProfileView {...props()} />);
    const baldosa = screen.getByText('Sa Calobra de una tirada').closest('article');
    expect(baldosa).not.toBeNull();

    const texto = baldosa?.textContent ?? '';
    expect(texto).toContain('84,0 km');
    // SIN punto de millar: `(1980).toLocaleString("es-ES")` es "1980". El Figma escribe
    // «1.980 m+», pero en español el separador no se pone hasta cinco cifras, y aquí
    // manda el idioma, no el mockup — el resto de la aplicación ya usa `toLocaleString`.
    expect(texto).toContain('1980 m+');
    // 213 minutos son 3:33, no «213 min».
    expect(texto).toContain('3:33');
    expect(texto).toContain('42');
    expect(texto).toMatch(/Récord/i);
  });

  it('dice CUÁNTAS quedan, no un «ver más» a secas', () => {
    const { container } = render(<PublicProfileView {...props()} />);
    expect(container.textContent).toContain('(1 / 87)');
  });

  it('CONTROL · si ya están todas, NO se ofrece ver más', () => {
    // Un enlace de «ver más» cuando no hay más lleva a una pantalla vacía.
    const { container } = render(<PublicProfileView {...props({ postsTotal: 1 })} />);
    expect(container.textContent).not.toMatch(/Ver más publicaciones/i);
  });

  it('sin publicaciones lo dice, en vez de dejar la rejilla vacía', () => {
    const { container } = render(<PublicProfileView {...props({ posts: [] })} />);
    expect(container.textContent).toMatch(/todavía no ha publicado/i);
  });

  it('un fallo al traerlas es un ESTADO, no una pantalla en blanco', () => {
    const { container } = render(<PublicProfileView {...props({ posts: [], postsError: true })} />);
    expect(container.textContent).toMatch(/no se han podido cargar/i);
  });
});

describe('PublicProfileView · qué se ve del perfil', () => {
  it('un perfil PÚBLICO no dice que veas menos de lo que hay', () => {
    const { container } = render(<PublicProfileView {...props()} />);
    expect(container.textContent).toMatch(/perfil es público/i);
  });

  it('uno de SOLO SEGUIDORES sí lo avisa', () => {
    // El S4 escribe siempre «Solo ves lo que Laura comparte con sus seguidores». Decirlo
    // también en un perfil público sería afirmar una restricción que no existe.
    const { container } = render(
      <PublicProfileView {...props({ profile: { ...PERFIL, visibility: 'followers' } })} />,
    );
    expect(container.textContent).toMatch(/solo ves lo que comparte/i);
  });
});

describe('PublicProfileView · seguir', () => {
  it('el botón dice SEGUIR y avisa de su estado a quien no ve el color', () => {
    render(<PublicProfileView {...props()} />);
    const boton = screen.getByRole('button', { name: /seguir/i });
    expect(boton.getAttribute('aria-pressed')).toBe('false');
  });

  it('siguiendo ya, cambia de rótulo y de estado', () => {
    render(<PublicProfileView {...props({ profile: { ...PERFIL, is_following: true } })} />);
    const boton = screen.getByRole('button', { name: /siguiendo/i });
    expect(boton.getAttribute('aria-pressed')).toBe('true');
  });

  it('CONTROL · en tu propio perfil no hay botón de seguir', () => {
    render(<PublicProfileView {...props({ profile: { ...PERFIL, is_self: true } })} />);
    expect(screen.queryByRole('button', { name: /seguir/i })).toBeNull();
  });
});

describe('PublicProfileView · pestañas', () => {
  it('sólo hay las DOS que tienen datos detrás', () => {
    render(<PublicProfileView {...props()} />);
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    // El Figma dibuja seis (Fotos, Rutas, Retos, Clubes). Cuatro pestañas que
    // devolverían las cuatro lo mismo son cuatro mentiras, no una navegación.
    expect(tabs).toEqual(['Publicaciones', 'Insignias']);
  });

  it('cambiar de pestaña cambia lo que se enseña', () => {
    render(<PublicProfileView {...props()} />);
    // CONTROL: antes de pulsar, la baldosa está; la insignia no.
    expect(screen.getByText('Sa Calobra de una tirada')).toBeTruthy();
    expect(screen.queryByText('Early adopter')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /insignias/i }));

    expect(screen.queryByText('Sa Calobra de una tirada')).toBeNull();
    expect(screen.getByText('Early adopter')).toBeTruthy();
    expect(screen.getByText('200 entrenos')).toBeTruthy();
  });
});
