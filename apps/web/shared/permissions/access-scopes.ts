// EL VOCABULARIO DE PERMISOS. Una sola definición para toda la aplicación.
//
// POR QUÉ VIVE EN `shared/` Y NO EN UNA FEATURE
//
// Hasta ahora los cuatro permisos (`CoachAccess`) sólo existían dentro de
// `features/planning/my-coaches`: el atleta los concedía en un formulario, se guardaban,
// se podían retirar… y NADIE MÁS LOS LEÍA. Ni el roster del entrenador, ni el calendario,
// ni el plan, ni el rendimiento, ni las facturas. Eran un formulario que no gobernaba
// nada, porque una feature no puede importar de otra (guard B1) y el resto de la
// aplicación no tenía forma de nombrarlos siquiera.
//
// Por eso el vocabulario sube a `shared/`: es lo único que permite que la feature que
// CONCEDE el permiso y las features que EXPONEN los datos hablen del mismo concepto sin
// romper la regla. `shared/` no depende de nada (B3), así que es el sitio correcto para
// algo que todos necesitan y nadie posee.
//
// ⚠️ ESTO NO ES SEGURIDAD. Es vocabulario y contrato. La autorización de verdad la hace
// el backend en cada petición (ver `docs/specs/PERMISSIONS_BACKEND_ALIGNMENT.md`): un
// permiso comprobado en el navegador se salta editando `localStorage`.

import { z } from "zod";

/**
 * QUÉ se concede. Cuatro ámbitos separados y no un booleano "tiene acceso", porque son
 * cuatro decisiones distintas: el preparador de fuerza necesita el plan y no tiene por
 * qué ver el peso ni el sueño.
 *
 * El orden es el de sensibilidad creciente y la interfaz lo respeta al pintarlos: el
 * último es el que hay que mirar dos veces antes de conceder.
 */
export const AccessScopeSchema = z.enum([
	"plan",
	"activities",
	"metrics",
	"health",
]);
export type AccessScope = z.infer<typeof AccessScopeSchema>;

/** Los cuatro ámbitos, en orden de sensibilidad. Para pintar listas sin escribirlas a mano. */
export const ACCESS_SCOPES = [
	"plan",
	"activities",
	"metrics",
	"health",
] as const;

/**
 * Ámbitos que son CATEGORÍA ESPECIAL de datos (salud, RGPD art. 9).
 *
 * No es una etiqueta decorativa: sobre estos ámbitos el backend debe registrar QUIÉN
 * accedió y CUÁNDO (`GET access/grants/{id}/audit`). Un entrenador puede leer hoy el
 * peso, el sueño y las lesiones de un atleta sin que quede rastro en ninguna parte, y
 * eso es lo que este array marca como distinto.
 */
export const SENSITIVE_SCOPES: readonly AccessScope[] = ["health"];

export function isSensitiveScope(scope: AccessScope): boolean {
	return SENSITIVE_SCOPES.includes(scope);
}

/**
 * ACCESO MÍNIMO: lo justo para poder entrenar a alguien.
 *
 * La salud NO entra por defecto, y el resto tampoco entra "por comodidad": conceder es
 * un acto, no una omisión. Es el mismo criterio que ya seguía el modal de invitar coach
 * y ahora es el de todo el producto.
 */
export const DEFAULT_ACCESS_SCOPES: readonly AccessScope[] = [
	"plan",
	"activities",
];

/**
 * Ámbito que cada lectura de datos ajenos CONSUME. Es la tabla que traduce "esta
 * pantalla" a "este permiso", y es lo que permite decirle al backend qué tiene que
 * exigir en cada endpoint sin que cada feature se lo invente.
 *
 * Las claves son las rutas del contrato SIN el prefijo `/api/v1` y con `{}` en los
 * parámetros, tal y como se escriben en los contratos.
 */
export const SCOPE_BY_READ: Readonly<Record<string, AccessScope>> = {
	// El plan y todo lo que lo edita.
	"season/plan-detail": "plan",
	"season/plan-versions": "plan",
	"planning/sessions": "plan",
	"planning/calendar-view": "plan",
	"athletes/{id}/week": "plan",
	// Lo que el atleta ha hecho de verdad.
	activities: "activities",
	"athletes/{id}": "activities",
	athletes: "activities",
	// Umbrales y curvas.
	performance: "metrics",
	"user-profile/zones": "metrics",
	// Categoría especial.
	"monitoring/live/{pin}": "health",
	wellness: "health",
};
