// Test de CONTRATO — cuenta RECIÉN REGISTRADA (perfil provisionado pero vacío).
//
// Es el caso que rompe hoy y que las cuentas de prueba tapan: el fixture
// user-profile.json está completo, así que ningún test cubría un perfil a medias.
// Payload observado contra beta con la cuenta QA (.qa/qa-account.txt):
//   firstName '' · lastName '' · birthDate 1900-01-01 (centinela de provisioning)
//   · phone null · avatarUrl null · sports []
//
// Cubre las dos mitades de la entrega:
//   · nulabilidad — el parse tolera lo que el DTO permite (null / clave ausente en
//     los campos que el C# declara nullable) y SIGUE detectando drift (.strict()).
//   · fallbacks   — nombre vacío cae a email, centinela de fecha no se enseña como
//     cumpleaños, y getMissingProfileFields dice qué falta para poder guardar.

import { describe, expect, it } from 'vitest';

import {
  UNKNOWN_BIRTHDATE,
  UserProfileUpdateSchema,
  UserProfileViewSchema,
  composeUserProfile,
  getMissingProfileFields,
  isProfileIncomplete,
} from './profile.contract';

/** GET /api/v1/users/me/profile de una cuenta recién registrada (verificado en beta). */
const FRESH_ACCOUNT = {
  userId: '33333333-3333-4333-8333-333333333333',
  firstName: '',
  lastName: '',
  birthDate: UNKNOWN_BIRTHDATE,
  phone: null,
  avatarUrl: null,
  timeZone: 'Europe/Madrid',
  useSimplifiedVocabulary: false,
  sports: [],
};

const QA_EMAIL = 'claude-qa-1784817193@trainingview.test';

describe('perfil de cuenta recién registrada', () => {
  describe('UserProfileViewSchema (nulabilidad = la del DTO)', () => {
    it('parsea el perfil vacío de una cuenta recién registrada', () => {
      expect(() => UserProfileViewSchema.parse(FRESH_ACCOUNT)).not.toThrow();
    });

    it('acepta sin deportes y normaliza a lista vacía', () => {
      const { sports, ...withoutSports } = FRESH_ACCOUNT;
      expect(UserProfileViewSchema.parse({ ...withoutSports, sports: null }).sports).toEqual([]);
      expect(UserProfileViewSchema.parse(withoutSports).sports).toEqual([]);
    });

    it('acepta phone y avatarUrl ausentes (el C# los declara nullable) → null', () => {
      const { phone, avatarUrl, ...withoutOptionals } = FRESH_ACCOUNT;
      const parsed = UserProfileViewSchema.parse(withoutOptionals);
      expect(parsed.phone).toBeNull();
      expect(parsed.avatarUrl).toBeNull();
    });

    it('acepta los campos nullable de un deporte a null', () => {
      const parsed = UserProfileViewSchema.parse({
        ...FRESH_ACCOUNT,
        sports: [
          {
            sportProfileId: '44444444-4444-4444-8444-444444444444',
            sportId: 1,
            sportCode: 'running',
            isPrimary: true,
            level: null,
            weeklySessionsTarget: null,
            preferredSessionDurationMin: null,
            primaryGoal: null,
            experienceYears: null,
          },
        ],
      });
      expect(parsed.sports[0]?.level).toBeNull();
    });

    it('sigue siendo strict: una clave desconocida lanza (detector de drift vivo)', () => {
      expect(() => UserProfileViewSchema.parse({ ...FRESH_ACCOUNT, nickname: 'x' })).toThrow();
    });

    it('NO relaja a nullable lo que el DTO declara NOT NULL (firstName/timeZone)', () => {
      expect(() => UserProfileViewSchema.parse({ ...FRESH_ACCOUNT, firstName: null })).toThrow();
      expect(() => UserProfileViewSchema.parse({ ...FRESH_ACCOUNT, timeZone: null })).toThrow();
    });
  });

  describe('fallbacks visibles', () => {
    it('sin nombre, el display name cae al email de la cuenta', () => {
      const view = UserProfileViewSchema.parse(FRESH_ACCOUNT);
      const profile = composeUserProfile(view, {
        email: QA_EMAIL,
        display_name: null,
      });
      expect(profile.display_name).toBe(QA_EMAIL);
      expect(profile.first_name).toBe('');
    });

    it('el centinela 1900-01-01 no se enseña como fecha de nacimiento', () => {
      const view = UserProfileViewSchema.parse(FRESH_ACCOUNT);
      expect(composeUserProfile(view).date_of_birth).toBeNull();
    });

    it('una fecha real sí se conserva', () => {
      const view = UserProfileViewSchema.parse({
        ...FRESH_ACCOUNT,
        birthDate: '1990-04-15',
      });
      expect(composeUserProfile(view).date_of_birth).toBe('1990-04-15');
    });

    it('sin avatar, avatar_url queda a null (la UI cae a iniciales)', () => {
      const view = UserProfileViewSchema.parse(FRESH_ACCOUNT);
      expect(composeUserProfile(view).avatar_url).toBeNull();
    });
  });

  describe('getMissingProfileFields', () => {
    it('lista lo que falta en una cuenta recién registrada', () => {
      const view = UserProfileViewSchema.parse(FRESH_ACCOUNT);
      expect(getMissingProfileFields(view)).toEqual(['first_name', 'last_name', 'birthdate']);
      expect(isProfileIncomplete(view)).toBe(true);
    });

    it('cuenta también la zona horaria vacía', () => {
      const view = UserProfileViewSchema.parse({
        ...FRESH_ACCOUNT,
        timeZone: '',
      });
      expect(getMissingProfileFields(view)).toContain('timezone');
    });

    it('funciona igual sobre el perfil RICO que consume el UI', () => {
      const profile = composeUserProfile(UserProfileViewSchema.parse(FRESH_ACCOUNT));
      expect(getMissingProfileFields(profile)).toEqual(['first_name', 'last_name', 'birthdate']);
    });

    it('un perfil completo no reporta nada', () => {
      const view = UserProfileViewSchema.parse({
        ...FRESH_ACCOUNT,
        firstName: 'Martí',
        lastName: 'Verdejo',
        birthDate: '1990-04-15',
      });
      expect(getMissingProfileFields(view)).toEqual([]);
      expect(isProfileIncomplete(view)).toBe(false);
    });
  });

  describe('UserProfileUpdateSchema (lo que el PUT del backend exige)', () => {
    it('rechaza nombre o apellidos vacíos (el C# los marca [Required])', () => {
      expect(UserProfileUpdateSchema.safeParse({ first_name: '' }).success).toBe(false);
      expect(UserProfileUpdateSchema.safeParse({ last_name: '   ' }).success).toBe(false);
    });

    it('rechaza una zona horaria vacía', () => {
      expect(UserProfileUpdateSchema.safeParse({ timezone: '' }).success).toBe(false);
    });

    it('rechaza una dataURL de avatar (el C# valida [Url] http/https)', () => {
      const result = UserProfileUpdateSchema.safeParse({
        avatar_url: 'data:image/png;base64,iVBORw0KGgo=',
      });
      expect(result.success).toBe(false);
    });

    it('acepta una URL http(s) de avatar y su borrado explícito', () => {
      expect(
        UserProfileUpdateSchema.safeParse({
          avatar_url: 'https://cdn.trainingview.es/a.png',
        }).success,
      ).toBe(true);
      expect(UserProfileUpdateSchema.safeParse({ avatar_url: null }).success).toBe(true);
    });
  });
});
