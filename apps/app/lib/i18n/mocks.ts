// MSW handler del i18n remoto (TV-559). En dev/mock devuelve overrides VACÍOS:
// el app se comporta exactamente como hoy (100% diccionarios estáticos). El
// backend real (derivado del store i18n del admin) devolverá aquí las claves que
// el operador haya editado en el apartado /admin/i18n, y el provider las mergea.
//
// Para probar el merge en local, basta devolver p.ej.
//   overrides: { 'auth.topbar.no_account': '¿Aún no tienes cuenta? (override demo)' }

import { http, HttpResponse } from 'msw';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const i18nHandlers = [
  http.get(`${API}/i18n/:locale`, ({ params }) =>
    HttpResponse.json({ locale: String(params.locale), overrides: {} }),
  ),
];
