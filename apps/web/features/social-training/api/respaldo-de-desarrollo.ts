// El respaldo al fixture, acotado a desarrollo.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA, MEDIDO
//
// Los CINCO contratos de social-training terminaban igual:
//
//     } catch (error) {
//       // Fallback to fixture
//       return fixture as any;
//     }
//
// Eso es una fábrica de fallos silenciosos, y de los caros: si el backend devuelve un 500,
// si el token ha caducado, o si el esquema no casa con la respuesta, la pantalla NO falla.
// Enseña el fixture —cinco clubes de Barcelona y Girona inventados, cuatro retos, cinco
// quedadas— como si fueran los datos del usuario. Nada rojo, nada en consola, nada en el
// estado de error que cada vista ya tiene construido.
//
// Y no es hipotético: el propio esquema de gamificación exige `xpToNext` y el backend
// (`SocialTrainingEndpoints.cs:26-34`) NO lo manda, así que su `.parse()` lanza SIEMPRE y
// esa pantalla lleva enseñando el fixture desde el primer día — en beta también.
//
// El `as any` remata: apaga el único comprobador que podría haber avisado.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ NO SE BORRA EL RESPALDO, Y QUÉ SE HACE EN SU LUGAR
//
// El respaldo tiene sentido EN DESARROLLO: estos módulos son frontend-first, se diseñan
// contra el fixture y sin él no se puede trabajar en la pantalla sin backend delante.
//
// Lo que no tiene sentido es en producción, donde convierte una avería en una mentira.
// Aquí se separa: en desarrollo devuelve el fixture y AVISA por consola de que lo está
// haciendo; en producción deja que el error suba, y entonces cada vista pinta su estado
// de error — que existe, está diseñado y hasta ahora no se veía nunca.

/**
 * Devuelve el fixture en desarrollo; en producción relanza.
 *
 * @param error   lo que lanzó la llamada real.
 * @param fixture la respuesta de ejemplo con la que seguir trabajando en local.
 * @param donde   nombre del endpoint, para que el aviso diga cuál se ha caído.
 */
/**
 * Los endpoints que se están sirviendo del fixture AHORA MISMO.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUÉ UN REGISTRO Y NO SÓLO UN `console.warn`
 *
 * El aviso por consola estaba puesto y no sirvió. Medido esta semana: los CINCO ficheros
 * de handlers MSW de social-training existían y ninguno estaba registrado
 * (`socialTrainingHandlers` era un array vacío), así que las cinco pantallas llevaban
 * quién sabe cuánto sirviendo el fixture. El aviso salía en consola en cada carga y nadie
 * lo vio, porque nadie mira la consola cuando la pantalla se ve bien.
 *
 * Es el mismo patrón que ya me ha mordido tres veces: los siete handlers de atletas
 * comentados en bloque, dos suites de tests que no transpilaban, y esto. Los tres se leen
 * como éxito.
 *
 * Un aviso que hay que ir a buscar no es un aviso. Éste registro lo lee
 * `AvisoDeRespaldo`, que lo pinta ENCIMA de la pantalla en desarrollo.
 */
const sirviendoFixture = new Set<string>();
const oyentes = new Set<() => void>();

/** Para `useSyncExternalStore`. Devuelve la MISMA referencia si nada ha cambiado. */
let instantanea: readonly string[] = [];
function recalcular() {
  instantanea = [...sirviendoFixture].sort();
  for (const avisar of oyentes) avisar();
}

export function endpointsConRespaldo(): readonly string[] {
  return instantanea;
}

export function suscribirseAlRespaldo(alCambiar: () => void): () => void {
  oyentes.add(alCambiar);
  return () => {
    oyentes.delete(alCambiar);
  };
}

export function respaldoDeDesarrollo<T>(error: unknown, fixture: T, donde: string): T {
  if (process.env.NODE_ENV === 'production') {
    throw error;
  }

  // El aviso importa tanto como el respaldo: sin él, en local tampoco se distingue un
  // backend caído de uno que responde bien.
  console.warn(
    `[social-training] ${donde} ha fallado y se está sirviendo el fixture. En producción esto mostraría el estado de error de la pantalla.`,
    error,
  );

  // Y ADEMÁS se anota, para que se vea en pantalla. Sólo si es nuevo: un endpoint que
  // falla en cada refresco no debe disparar un render por cada intento.
  if (!sirviendoFixture.has(donde)) {
    sirviendoFixture.add(donde);
    recalcular();
  }

  return fixture;
}
