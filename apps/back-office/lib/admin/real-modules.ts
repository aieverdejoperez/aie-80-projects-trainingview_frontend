// lib/admin/real-modules.ts — mock SELECTIVO del back-office (entrada local).
//
// Re-export de la fuente de verdad compartida (`@shared/auth`), que vive en
// apps/app/shared para que también la consuma el cliente HTTP compartido
// (client.ts / refresh-session.ts), que NO puede importar internos del
// back-office. Aquí se expone con la ruta local que usa el back-office
// (`@/lib/admin/real-modules`), cumpliendo el guard cross-app.
//
// `NEXT_PUBLIC_REAL_BACKOFFICE_MODULES` vacía = TODO mock (local dev intacto).
// Ej. `=auth,sports-catalog,billing-sales` → esos 3 pegan al API real; el resto
// sigue interceptado por MSW.

export {
  REAL_MODULES,
  isRealModule,
  isRealApiPath,
  isAdminPathname,
} from '@shared/auth';
