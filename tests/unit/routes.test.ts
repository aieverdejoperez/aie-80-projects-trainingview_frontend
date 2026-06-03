// Tests del route registry generado.
// Cubre: builders devuelven path correcto, locale prefix opcional, metadatos.

import { describe, expect, it } from 'vitest';

import {
  EXTERNAL,
  PATHS,
  PROTECTED_PATHS,
  ROUTES,
  ROUTING_META,
  withLocale,
} from '@/lib/routes/gen';

describe('routes/gen', () => {
  describe('PATHS plain constants', () => {
    it('expone los paths auth canónicos', () => {
      expect(PATHS['auth.login']).toBe('/auth/login');
      expect(PATHS['auth.login.twoFa']).toBe('/auth/login/2fa');
      expect(PATHS['auth.login.twoFa.recovery']).toBe('/auth/login/2fa/recovery');
      expect(PATHS['auth.signUp']).toBe('/auth/sign-up');
      expect(PATHS['auth.signUp.verify']).toBe('/auth/sign-up/verify');
      expect(PATHS['auth.recovery']).toBe('/auth/recovery');
      expect(PATHS['auth.recovery.confirm']).toBe('/auth/recovery/confirm');
      // `/logout` NO está en el registro: es infra (route handler), no página de
      // producto. Vive fuera del namespace /auth/ y del prefijo de locale.
      expect('auth.logout' in PATHS).toBe(false);
    });

    it('expone paths admin con prefijo /admin', () => {
      expect(PATHS['admin.auth.login']).toBe('/admin/auth/login');
      expect(PATHS['admin.auth.login.twoFa']).toBe('/admin/auth/login/2fa');
      expect(PATHS['admin.dashboard']).toBe('/admin/dashboard');
    });

    it('slugs en inglés en todas las áreas (convención canónica, ADR routing-002)', () => {
      expect(PATHS['app.home']).toBe('/home');
      expect(PATHS['app.planning.calendar']).toBe('/planning/calendar');
      expect(PATHS['app.settings.security']).toBe('/settings/security');
      expect(PATHS['landing.home']).toBe('/');
      expect(PATHS['landing.support']).toBe('/support');
    });
  });

  describe('ROUTES builder tree', () => {
    it('builders sin locale devuelven path absoluto sin prefijo', () => {
      expect(ROUTES.auth.login()).toBe('/auth/login');
      expect(ROUTES.auth.login.twoFa()).toBe('/auth/login/2fa');
      expect(ROUTES.auth.login.twoFa.recovery()).toBe('/auth/login/2fa/recovery');
      expect(ROUTES.auth.signUp()).toBe('/auth/sign-up');
      expect(ROUTES.auth.signUp.verify()).toBe('/auth/sign-up/verify');
      expect(ROUTES.auth.recovery()).toBe('/auth/recovery');
      expect(ROUTES.auth.recovery.confirm()).toBe('/auth/recovery/confirm');
      expect(ROUTES.auth.signUp.welcome()).toBe('/auth/sign-up/welcome');
    });

    it('builders con locale añaden prefijo correcto', () => {
      expect(ROUTES.auth.login('es')).toBe('/es/auth/login');
      expect(ROUTES.auth.login('en')).toBe('/en/auth/login');
      expect(ROUTES.auth.signUp('fr')).toBe('/fr/auth/sign-up');
      expect(ROUTES.app.home('en')).toBe('/en/home');
    });

    it('landing.home root path se mapea correctamente con/sin locale', () => {
      expect(ROUTES.landing.home()).toBe('/');
      expect(ROUTES.landing.home('es')).toBe('/es');
    });

    it('builder anidado tiene tanto invocación como sub-rutas', () => {
      // ROUTES.auth.login es callable Y tiene .twoFa, .sso, .magicLink
      expect(typeof ROUTES.auth.login).toBe('function');
      expect(typeof ROUTES.auth.login.twoFa).toBe('function');
      expect(typeof ROUTES.auth.login.twoFa.recovery).toBe('function');
      expect(typeof ROUTES.auth.login.sso).toBe('function');
      expect(typeof ROUTES.auth.login.magicLink).toBe('function');
    });

    it('admin routes correctamente bajo /admin', () => {
      expect(ROUTES.admin.dashboard()).toBe('/admin/dashboard');
      expect(ROUTES.admin.auth.login()).toBe('/admin/auth/login');
      expect(ROUTES.admin.auth.login.twoFa()).toBe('/admin/auth/login/2fa');
      expect(ROUTES.admin.users('en')).toBe('/en/admin/users');
    });
  });

  describe('helpers', () => {
    it('withLocale añade prefijo o no según presencia', () => {
      expect(withLocale('/auth/login')).toBe('/auth/login');
      expect(withLocale('/auth/login', 'es')).toBe('/es/auth/login');
      expect(withLocale('/', 'es')).toBe('/es');
    });
  });

  describe('metadatos derivados', () => {
    it('PROTECTED_PATHS incluye rutas con requiresAuth', () => {
      // app/* tiene moduleMeta.requiresAuth en su declaración módulo, pero el
      // codegen actual mira sólo meta.requiresAuth por página. Verificamos las
      // marcadas explícitamente en admin.
      expect(PROTECTED_PATHS).toContain('/admin/dashboard');
      expect(PROTECTED_PATHS).toContain('/admin/users');
    });

    it('ROUTING_META expone locales + default', () => {
      expect(ROUTING_META.locales).toContain('es');
      expect(ROUTING_META.locales).toContain('en');
      expect(ROUTING_META.defaultLocale).toBe('es');
      expect(ROUTING_META.localePrefix).toBe('always');
    });

    it('EXTERNAL expone URLs externas estables', () => {
      expect(EXTERNAL.docs).toMatch(/^https:\/\//);
      expect(EXTERNAL.support).toMatch(/^mailto:/);
    });
  });
});
