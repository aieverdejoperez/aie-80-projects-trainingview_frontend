// De la lista de atletas del entrenador a la tarjeta «Mis atletas» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE
//
// Es la última tarjeta del nodo del inicio que faltaba (`19681:28425`, 898×287). El plan la
// daba por imposible con estas palabras: «no está, y no puede estar: el DTO del home no
// tiene `athletes`».
//
// La primera mitad es cierta y la conclusión no —quinta vez hoy con el mismo razonamiento—:
// `GET athletes` existe, `useAthletesQuery` está hecho, y su `AthleteSummary` trae nombre,
// deporte, carga de la semana, carga planificada y sesiones hechas contra planificadas. Con
// eso se sabe exactamente quién se ha pasado de carga y quién va corto, que es lo que la
// tarjeta pinta.
//
// Vive en `components/` porque el guard B1 prohíbe que `features/home` importe de
// `features/athletes`.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO SE PUEDE CUMPLIR, DICHO
//
// El nodo dibuja una MINI-ONDA de siete días por atleta. La lista no la trae: haría falta
// `useAthleteWeekQuery` POR ATLETA, o sea una petición por fila, para adornar una tarjeta
// de resumen. No se pinta y no se inventa; el contrato del inicio deja `spark` opcional.

import type { AthleteSummary } from '@/features/athletes';
import type { HomeCoachAthletes } from '@/features/home';

/**
 * Cuánto hay que desviarse de lo planificado para que salga como aviso, en tanto por uno.
 *
 * Un 20 % arriba o abajo es lo que en la práctica separa «una semana normal» de «esto hay
 * que mirarlo». Por encima, la tarjeta llamaría la atención sobre todo el mundo todas las
 * semanas y dejaría de servir.
 */
const DESVIO_QUE_IMPORTA = 0.2;

/**
 * `esEntrenador` cierra la misma puerta que en `negocio-del-home.ts`, y ésta era peor.
 *
 * `useAthletesQuery` tampoco pregunta por el rol y su handler de MSW responde a todo el
 * mundo, así que un DEPORTISTA veía el roster de un entrenador con la carga de otras
 * personas. Y `use-viewer-role.ts` deja escrito que caer a «deportista» es «el lado seguro,
 * porque enseñar de más el roster de un entrenador sería peor» — que es exactamente lo que
 * pasaba, sólo que por la otra puerta.
 */
export function atletasDelInicio(
  atletas: readonly AthleteSummary[] | undefined,
  esEntrenador: boolean,
): HomeCoachAthletes | undefined {
  if (!esEntrenador) return undefined;
  if (!atletas || atletas.length === 0) return undefined;

  const conDesvio = atletas
    .map((a) => ({ atleta: a, desvio: desvioDeCarga(a) }))
    .filter((x) => Math.abs(x.desvio) >= DESVIO_QUE_IMPORTA)
    // Primero el que más se ha pasado: si sólo se miran tres filas, que sean las que más
    // urgen. Por magnitud, no por signo — pasarse de carga y quedarse corto importan los dos.
    .sort((a, b) => Math.abs(b.desvio) - Math.abs(a.desvio));

  const alerts = conDesvio.slice(0, 3).map(({ atleta, desvio }) => {
    const pasado = desvio > 0;
    return {
      id: atleta.id,
      initials: iniciales(atleta.name),
      name: atleta.name,
      reason: pasado
        ? `Carga +${Math.round(desvio * 100)} % sobre lo planificado`
        : `Carga −${Math.round(Math.abs(desvio) * 100)} % de lo planificado`,
      // El color del deporte lo pone la tarjeta desde el catálogo; aquí viaja el código, que
      // es el dato. Inventar un hex aquí sería decidir el color fuera del catálogo.
      color: atleta.sport,
      actionLabel: pasado ? 'Ajustar carga' : 'Escribir',
      action: (pasado ? 'adjust' : 'message') as 'adjust' | 'message',
    };
  });

  const alDia = atletas.length - conDesvio.length;

  return {
    activeLabel: atletas.length === 1 ? '1 atleta activo' : `${atletas.length} atletas activos`,
    // Sólo se dice cuando hay alguien: «0 necesitan atención» es una frase que sobra.
    attentionLabel:
      conDesvio.length === 0
        ? 'Todos dentro de lo planificado'
        : conDesvio.length === 1
          ? '1 necesita atención'
          : `${conDesvio.length} necesitan atención`,
    alerts,
    stats: [
      { key: 'total', value: String(atletas.length), label: 'Atletas', tag: null },
      { key: 'al-dia', value: String(alDia), label: 'Al día', tag: null },
      {
        key: 'atencion',
        value: String(conDesvio.length),
        label: 'Con aviso',
        tag: null,
        // Rojo sólo si de verdad hay alguien: el contrato del inicio lo usa para teñir.
        alert: conDesvio.length > 0,
      },
    ],
  };
}

/**
 * Cuánto se desvía la carga de la semana respecto a la planificada, en tanto por uno.
 *
 * `plannedLoad` es `.positive()` en el contrato, así que no puede ser cero; aun así se
 * comprueba, porque un contrato es una promesa y esto se divide por él.
 */
function desvioDeCarga(a: AthleteSummary): number {
  if (!a.plannedLoad) return 0;
  return (a.weeklyLoad - a.plannedLoad) / a.plannedLoad;
}

/** «Marta Ruiz» → «MR». Una sola palabra da una sola letra, no dos de la misma. */
function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '?';
  if (partes.length === 1) return partes[0]!.charAt(0).toUpperCase();
  return (partes[0]!.charAt(0) + partes[partes.length - 1]!.charAt(0)).toUpperCase();
}
