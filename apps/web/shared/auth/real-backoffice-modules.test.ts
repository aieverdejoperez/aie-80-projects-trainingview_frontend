import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadModule(realModules: string[]) {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.stubEnv('NEXT_PUBLIC_REAL_BACKOFFICE_MODULES', realModules.join(','));
  return import('./real-backoffice-modules');
}

describe('real-backoffice-modules', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('activa identity-access para las rutas reales del catálogo', async () => {
    const { isRealApiPath, REAL_MODULES } = await loadModule(['identity-access']);

    expect(REAL_MODULES).toEqual(['identity-access']);
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/catalog/roles'),
    ).toBe(true);
    expect(
      isRealApiPath(
        'https://beta-backoffice.trainingview.es/api/v1/backoffice/catalog/roles/7/description',
      ),
    ).toBe(true);
    expect(
      isRealApiPath(
        'https://beta-backoffice.trainingview.es/api/v1/backoffice/catalog/permissions',
      ),
    ).toBe(true);
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/catalog-sync'),
    ).toBe(true);
    expect(
      isRealApiPath(
        'https://beta-backoffice.trainingview.es/api/v1/backoffice/roles/super_admin/permissions',
      ),
    ).toBe(true);
  });

  it('no filtra rutas ajenas al catálogo al activar identity-access', async () => {
    const { isRealApiPath } = await loadModule(['identity-access']);

    expect(isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users')).toBe(
      false,
    );
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/auth/login'),
    ).toBe(false);
  });

  it('activa users para detalle y acciones del usuario', async () => {
    const { isRealApiPath } = await loadModule(['users']);

    expect(isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users')).toBe(
      true,
    );
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users/123/profile'),
    ).toBe(true);
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users/123/roles'),
    ).toBe(true);
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users/123/audits'),
    ).toBe(true);
    expect(
      isRealApiPath('https://beta-backoffice.trainingview.es/api/v1/backoffice/users/123/suspend'),
    ).toBe(true);
  });
});
