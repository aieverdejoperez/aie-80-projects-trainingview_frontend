import { afterEach, describe, expect, it, vi } from 'vitest';

const API = 'https://beta-api.trainingview.es/api/v1';

async function loadModule(realModules: string[]) {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.stubEnv('NEXT_PUBLIC_REAL_APP_MODULES', realModules.join(','));
  return import('./real-app-modules');
}

describe('real-app-modules', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('sin módulos activos, todo sigue mockeado', async () => {
    const { isRealAppApiPath, REAL_APP_MODULES } = await loadModule([]);

    expect(REAL_APP_MODULES).toEqual([]);
    expect(isRealAppApiPath(`${API}/auth/login`, 'POST')).toBe(false);
  });

  it('una entrada sin verbo casa cualquier método (compatibilidad histórica)', async () => {
    const { isRealAppApiPath } = await loadModule(['auth']);

    expect(isRealAppApiPath(`${API}/auth/login`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/auth/sessions`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/auth/sessions/abc-123`, 'DELETE')).toBe(true);
    // y también sin método
    expect(isRealAppApiPath(`${API}/auth/login`)).toBe(true);
  });

  describe('training-session (entradas cualificadas por verbo y ancladas)', () => {
    // Los paths son los `handler.info.path` de MSW: parámetros como `:activityId`.
    // Verificado contra beta viva 2026-07-25: el módulo Training está desplegado y estos
    // dos endpoints responden 401 sin sesión (= existen).
    it('activa los DOS endpoints verificados en backend', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/programming`, 'GET')).toBe(true);
      expect(isRealAppApiPath(`${API}/activities/:activityId/schedule`, 'POST')).toBe(true);
    });

    it('⭐ POST /activities VUELVE a real: el alta planificada existe de nuevo en backend (R12 alta-actividad)', async () => {
      // Estuvo retirada mientras ConfigureActivity (muerto en la refactor CQRS) no
      // tuvo sustituto; con CreatePlannedManualActivity implementado, dejarla mock
      // violaría no-downgrade-to-mock y el modal crearía actividades huérfanas.
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities`, 'POST')).toBe(true);
    });

    it('GET sports-catalog/disciplines es real (catálogo para el selector del modal)', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/sports-catalog/disciplines`, 'GET')).toBe(true);
      // Anclado: una subruta hermana futura seguiría mockeada.
      expect(isRealAppApiPath(`${API}/sports-catalog/disciplines/abc`, 'GET')).toBe(false);
      expect(isRealAppApiPath(`${API}/sports-catalog/metrics`, 'GET')).toBe(false);
    });

    it('GET sports-catalog/sports es real (nivel padre del catálogo, verificado en backend)', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/sports-catalog/sports`, 'GET')).toBe(true);
      // Anclado: una subruta hermana futura (p.ej. sports/{id}) seguiría mockeada.
      expect(isRealAppApiPath(`${API}/sports-catalog/sports/abc`, 'GET')).toBe(false);
      // Cualificado por verbo: el catálogo es de solo lectura desde el app.
      expect(isRealAppApiPath(`${API}/sports-catalog/sports`, 'POST')).toBe(false);
      // Y no captura el hermano `disciplines` por prefijo compartido.
      expect(isRealAppApiPath(`${API}/sports-catalog`, 'GET')).toBe(false);
    });

    it('training-sessions/* es real (backend TV-716 mergeado en beta, 27-07) salvo DELETE, sin endpoint ni consumidor', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/training-sessions`, 'POST')).toBe(true);
      expect(isRealAppApiPath(`${API}/training-sessions`, 'GET')).toBe(true);
      expect(isRealAppApiPath(`${API}/training-sessions/:id`, 'GET')).toBe(true);
      expect(isRealAppApiPath(`${API}/training-sessions/:id`, 'PATCH')).toBe(true);
      expect(isRealAppApiPath(`${API}/training-sessions/:id`, 'DELETE')).toBe(false);
      // El ancla impide capturar el asistente frontend-first.
      expect(isRealAppApiPath(`${API}/training-sessions/assistant/generate`, 'POST')).toBe(false);
    });

    it('el resultado de actividad (R12, backend TV-863 mergeado) es real y anclado', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/:activityId/result`, 'POST')).toBe(true);
      expect(isRealAppApiPath(`${API}/activities/:activityId/result`, 'DELETE')).toBe(true);
    });

    it('⭐ NO desmockea GET /activities/catalog, que es frontend-first y no existe', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/catalog`, 'GET')).toBe(false);
    });

    it('⭐ el ancla impide capturar subrutas futuras que el backend no tenga', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/import`, 'POST')).toBe(false);
      expect(isRealAppApiPath(`${API}/activities/programming/export`, 'GET')).toBe(false);
    });

    it('no casa un verbo distinto sobre la misma ruta', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/programming`, 'POST')).toBe(false);
      expect(isRealAppApiPath(`${API}/activities/programming`, 'DELETE')).toBe(false);
      expect(isRealAppApiPath(`${API}/activities/:activityId/schedule`, 'GET')).toBe(false);
    });

    it('sin método, una entrada cualificada NO casa (degradación segura: sigue mockeado)', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/programming`)).toBe(false);
    });

    it('el método es case-insensitive', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(isRealAppApiPath(`${API}/activities/programming`, 'get')).toBe(true);
    });

    it('query string tras el path anclado sigue casando (los 5 filtros del programmingio)', async () => {
      const { isRealAppApiPath } = await loadModule(['training-session']);

      expect(
        isRealAppApiPath(
          `${API}/activities/programming?fromUtc=a&toUtc=b&seasonId=c&planificationId=d&hasSessionPlan=true`,
          'GET',
        ),
      ).toBe(true);
    });
  });

  describe('user-profile: límites de segmento', () => {
    it('users/me/profile no captura users/me/profile-extras', async () => {
      const { isRealAppApiPath } = await loadModule(['user-profile']);

      expect(isRealAppApiPath(`${API}/users/me/profile`, 'GET')).toBe(true);
      expect(isRealAppApiPath(`${API}/users/me/profile-extras`, 'GET')).toBe(false);
    });

    it('users/me/progress ya no se declara real (no existe en backend)', async () => {
      const { isRealAppApiPath } = await loadModule(['user-profile']);

      expect(isRealAppApiPath(`${API}/users/me/progress`, 'GET')).toBe(false);
    });
  });

  it('onboarding/skip no captura onboarding/skip-step', async () => {
    const { isRealAppApiPath } = await loadModule(['onboarding']);

    expect(isRealAppApiPath(`${API}/onboarding/skip`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/onboarding/skip-step`, 'POST')).toBe(false);
  });

  it('varios módulos activos se combinan', async () => {
    const { isRealAppApiPath } = await loadModule(['auth', 'training-session']);

    expect(isRealAppApiPath(`${API}/auth/login`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/activities/programming`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/feed`, 'GET')).toBe(false);
  });

  // Preset de staging (beta): el mismo que hornea docker-compose vía
  // DOCKER_APP_REAL_APP_MODULES. `training-session` forma parte de él, así que el programmingio
  // sale REAL en beta y deja de mockearse.
  it('el preset de staging deja el programmingio en real y no desmockea nada de más', async () => {
    const { isRealAppApiPath, REAL_APP_MODULES } = await loadModule([
      'auth',
      'onboarding',
      'user-profile',
      'user-contracts',
      'training-session',
      'planning',
    ]);

    expect(REAL_APP_MODULES).toContain('training-session');
    expect(isRealAppApiPath(`${API}/activities/programming`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/activities/:activityId/schedule`, 'POST')).toBe(true);
    // El alta planificada es real con el preset (R12 alta-actividad).
    expect(isRealAppApiPath(`${API}/activities`, 'POST')).toBe(true);
    // Y lo que no existe en beta sigue mockeado incluso con el preset entero activo.
    expect(isRealAppApiPath(`${API}/activities/catalog`, 'GET')).toBe(false);
    expect(isRealAppApiPath(`${API}/programmings`, 'GET')).toBe(false);
  });

  it('planning module routes match real paths when active', async () => {
    const { isRealAppApiPath } = await loadModule(['planning']);

    expect(isRealAppApiPath(`${API}/season/list`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/create`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/123/duplicate`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/456/status`, 'PATCH')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/789/plan/list`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/789/plan/create`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/789/plan/active`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/plan/abc/activate`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/plan/xyz`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/plan/xyz`, 'PATCH')).toBe(true);
    expect(isRealAppApiPath(`${API}/plan/xyz/cycle-schedule/bulk`, 'POST')).toBe(true);
  });

  // La visibilidad de planning ahora es real en TV-868/TV-891/TV-892 y permanece
  // anclada por método/parámetro para no capturar rutas hermanas.
  // TV-868 mergeado y desplegado en beta (verificado 2026-07-23): el backend
  // implementa GET/PUT /api/v1/season/{seasonId}/visibility y
  // GET/PUT /api/v1/planification/{planificationId}/visibility
  // (TrainingPlanningVisibilityEndpoints.cs). Con `planning` activo, ambas
  // subrutas van al backend real.
  it('season/:id/visibility y planification/:id/visibility son reales con planning activo (TV-868 mergeado)', async () => {
    const { isRealAppApiPath } = await loadModule(['planning', 'user-contracts']);

    expect(isRealAppApiPath(`${API}/season/2db800/visibility`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/2db800/visibility`, 'PUT')).toBe(true);
    expect(isRealAppApiPath(`${API}/planification/2db800/visibility`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/activity/2db800/visibility`, 'PUT')).toBe(true);

    expect(isRealAppApiPath(`${API}/planification/abc123/visibility`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/planification/abc123/visibility`, 'PUT')).toBe(true);

    // `season/{id}` exacto sigue siendo real (PATCH/DELETE en el backend).
    expect(isRealAppApiPath(`${API}/season/2db800`, 'PATCH')).toBe(true);
    expect(isRealAppApiPath(`${API}/season/2db800`, 'DELETE')).toBe(true);

    // `GET /api/v1/visibility` a secas (UserContracts) sigue mockeado: hoy
    // ningún contrato del frontend lo consume.
    expect(isRealAppApiPath(`${API}/visibility`, 'GET')).toBe(false);
  });
  it('user-contracts mantiene reales sus subrutas de visibility', async () => {
    const { isRealAppApiPath } = await loadModule(['user-contracts']);

    expect(isRealAppApiPath(`${API}/visibility/planning`, 'PUT')).toBe(true);
    expect(isRealAppApiPath(`${API}/visibility/profile`, 'PUT')).toBe(true);
    expect(isRealAppApiPath(`${API}/visibility/metrics`, 'PUT')).toBe(true);
    expect(isRealAppApiPath(`${API}/visibility/library`, 'PUT')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-contracts`, 'GET')).toBe(true);
  });
  it('user-relations lifecycle bypasses MSW for every backend endpoint', async () => {
    const { isRealAppApiPath } = await loadModule(['user-relations']);
    expect(isRealAppApiPath(`${API}/user-relations`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-relations`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-relations/abc`, 'GET')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-relations/abc/accept`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-relations/abc/reject`, 'POST')).toBe(true);
    expect(isRealAppApiPath(`${API}/user-relations/abc/accept`, 'GET')).toBe(false);
  });
});
