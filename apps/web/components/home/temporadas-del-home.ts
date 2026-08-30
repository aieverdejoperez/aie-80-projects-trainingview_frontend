// Las temporadas QUE TIENES pero que no están activas, para el hueco del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL CALLEJÓN SIN SALIDA QUE ESTO CIERRA
//
// Medido el 30-08-2026, con Laurent delante: tiene una temporada creada y el inicio enseña
// un hueco. La cadena entera:
//
//   1. Una temporada recién creada NACE en `borrador` — `TrainingEfModels.cs:44`.
//   2. El inicio sólo pinta la que esté en `activa` — `GetTrainingOverview.cs:34,160`,
//      y el propio comentario del backend dice «no se promociona un borrador».
//   3. El hueco del inicio decía: «si ya has creado alguna y no la ves aquí, es que sigue
//      en borrador: ábrela y actívala».
//   4. **Esa acción no existía en ninguna pantalla.** `PATCH season/{id}/status` está en el
//      backend (`TrainingPlanningEndpoints.cs:129`), `setSeasonStatus` está en el contrato
//      y `useSetSeasonStatusMutation` está escrito — y `grep` sobre todos los `.tsx` del
//      repo devuelve CERO llamadas. El menú que la ofrecía (`seasons-view.tsx`) no lo
//      renderiza nadie: la ruta de temporadas monta el creador.
//
// O sea: se le decía a alguien que hiciera algo que la aplicación no le dejaba hacer. Un
// interruptor que no apaga nada, escrito en la única pantalla que iba a leer.
//
// Vive en `components/` porque el guard B1 prohíbe que `features/home` importe de
// `features/planning`. Mismo patrón que las otras seis piezas de esta carpeta.

import type { SeasonRef } from '@/features/planning/seasons';

export interface TemporadaActivable {
  id: string;
  name: string;
  /** Lo que hay que decir de ella: «en borrador», «completada», «archivada». */
  estado: string;
  /** `false` para las completadas y archivadas: activar ésas no es lo que se quiere. */
  activable: boolean;
}

const ESTADO: Record<string, { texto: string; activable: boolean }> = {
  borrador: { texto: 'en borrador', activable: true },
  completada: { texto: 'completada', activable: false },
  archivada: { texto: 'archivada', activable: false },
};

/**
 * Las temporadas que existen y NO están activas, ordenadas para que las de borrador —las
 * que de verdad se pueden activar— salgan primero.
 *
 * Devuelve lista vacía si no hay ninguna, y ahí el inicio vuelve a su hueco de siempre:
 * «no tienes ninguna, crea la primera». Son dos mensajes distintos para dos situaciones
 * distintas, y hasta hoy se daba el mismo para las dos.
 */
export function temporadasActivables(temporadas: SeasonRef[] | undefined): TemporadaActivable[] {
  if (!temporadas?.length) return [];

  return temporadas
    .filter((t) => t.status && t.status !== 'activa')
    .map((t) => {
      const e = ESTADO[t.status ?? 'borrador'] ?? ESTADO.borrador;
      return {
        id: t.id,
        name: t.name,
        estado: e?.texto ?? 'en borrador',
        activable: e?.activable ?? true,
      };
    })
    .sort((a, b) => Number(b.activable) - Number(a.activable));
}
