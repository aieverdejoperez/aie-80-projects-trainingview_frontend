import { ROUTES } from '@/lib/routes/gen';
import { describe, expect, it } from 'vitest';
import { isRouteActive, topNavForRole } from '../../../lib/nav/top-nav-config';

describe('season privacy navigation', () => {
  const seasonSlug = 'temporada-2027-71c7ac';
  const privacyRoute = ROUTES.app.season.bySeason.privacy();

  it('exposes Privacidad in the season sub-navigation for every role', () => {
    for (const role of ['deportista', 'entrenador', 'empresa'] as const) {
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
