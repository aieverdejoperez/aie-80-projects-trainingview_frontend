// shared/auth — superficie pública de sesión para consumidores cross-app.
// El back-office gestiona el access token de su sesión admin con estos helpers.
export { setAccessToken, clearAccessToken } from '@/lib/auth/session';
