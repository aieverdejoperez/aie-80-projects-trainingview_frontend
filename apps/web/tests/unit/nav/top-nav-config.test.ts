import { ROUTES } from '@/lib/routes/gen';
import { describe, expect, it } from 'vitest';
import { isRouteActive, topNavForRole } from '../../../lib/nav/top-nav-config';

describe('season privacy navigation', () => {
  const seasonSlug = 'temporada-2027-71c7ac';
  const privacyRoute = ROUTES.app.season.bySeason.privacy();

  it('exposes Privacidad in the season sub-navigation for the roles that have it', () => {
    for (const role of ['deportista', 'empresa'] as const) {
      const seasonSection = topNavForRole(role).find((section) => section.id === 'calendario');
      expect(seasonSection?.sub).toContainEqual({
        id: 'privacidad',
        label: 'Privacidad',
        route: privacyRoute,
        icon: 'privacy',
        dividerBefore: true,
      });
    }
  });

  it('marks the privacy tab active for the current season slug', () => {
    expect(isRouteActive(`/season/${seasonSlug}/privacy`, privacyRoute)).toBe(true);
    expect(isRouteActive(`/season/${seasonSlug}/calendar`, privacyRoute)).toBe(false);
    expect(isRouteActive(`/season/${seasonSlug}/plan`, privacyRoute)).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// EL ENTRENADOR NO VEIA «TEMPORADA» (27-08-2026)
//
// La seccion `calendario` declaraba `roles: ['deportista', 'empresa']`, asi que en modo
// Entrenador desaparecia del menu superior y no habia forma de llegar a
// `/season/<slug>/...` pulsando nada — justo donde un entrenador trabaja: programacion,
// plan, sesiones y rendimiento.
//
// El propio fichero declara en su cabecera el orden de Figma R007 para modo Entrenador —
// «Inicio · Atletas · Calendario · Mensajes · Negocio · Marketplace»— y `calendario` es
// el id de esa seccion: el codigo contradecia a su propia especificacion.
//
// Esta prueba se pone ROJA si alguien vuelve a quitarle el rol.
describe('el menu superior por rol', () => {
  it('el ENTRENADOR ve Temporada', () => {
    const secciones = topNavForRole('entrenador');
    expect(secciones.length).toBeGreaterThan(0);
    expect(secciones.map((s) => s.id)).toContain('calendario');
  });

  it('los tres roles ven Temporada', () => {
    for (const rol of ['deportista', 'entrenador', 'empresa'] as const) {
      expect(
        topNavForRole(rol).map((s) => s.id),
        `el rol ${rol} no ve Temporada`,
      ).toContain('calendario');
    }
  });

  it('el entrenador conserva lo suyo: Atletas y Negocio', () => {
    // Control: si el filtro por rol se rompiera del todo, estas dos tambien se caerian y
    // el test de arriba pasaria por el motivo equivocado.
    const ids = topNavForRole('entrenador').map((s) => s.id);
    expect(ids).toContain('atletas');
    expect(ids).toContain('negocio');
  });
});
