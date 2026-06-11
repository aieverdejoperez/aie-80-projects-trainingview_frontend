// shared/auth — superficie pública de sesión para consumidores cross-app.
// El back-office gestiona el access token de su sesión admin con estos helpers.
export { setAccessToken, clearAccessToken } from '@/lib/auth/session';

// Mock SELECTIVO del back-office: qué módulos pegan al API real (resto = MSW).
export {
  REAL_MODULES,
  isRealModule,
  isRealApiPath,
  isAdminPathname,
} from '@/shared/auth/real-backoffice-modules';
