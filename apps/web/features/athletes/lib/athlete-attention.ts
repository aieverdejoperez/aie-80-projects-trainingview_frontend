// A QUIÉN hay que mirar hoy. Convierte el roster —una lista alfabética de gente— en una
// lista de trabajo ordenada por urgencia.
//
// Por qué existe: la pantalla de atletas contestaba "¿quiénes son mis atletas?", que es
// una pregunta que el entrenador ya sabe responder. La que no puede responder de un
// vistazo con 24 fichas delante es "¿a quién le pasa algo?". Los datos para saberlo ya
// venían en la lista (carga, cumplimiento, próxima sesión, cuota); lo que faltaba era
// leerlos juntos.
//
// Reglas de diseño de este módulo:
//
//  · UNA fila por atleta, nunca cinco. Quien va pasado de carga, no cumple y además debe
//    la cuota es UN problema, no tres; se pinta por su motivo más grave y los demás se
//    cuentan al lado. Si no, los tres o cuatro casos peores inundan la lista y tapan al
//    resto.
//  · Los umbrales NO se declaran aquí: salen de `athlete-health.ts`, que es donde ya
//    estaban. Un segundo juego de cortes es la forma garantizada de que el mismo 74 %
//    sea urgente en un sitio y normal en el de al lado.
//  · Descanso y pausa NO generan avisos por no tener sesión programada. Es su estado
//    normal: avisar de eso es perseguir a quien está exactamente donde debe estar.

import type { AthleteSummary } from '../api/contracts/athletes.contract';
import {
  COMPLIANCE_WARN,
  type HealthLevel,
  compliancePct,
  formatLoadDeviation,
  loadDeviationLevel,
} from './athlete-health';

export type AttentionReason =
  /** Carga real un 20 % o más por encima del plan. */
  | 'overload'
  /** El servidor lo marca en riesgo por sus propios criterios. */
  | 'risk'
  /** Cumplimiento por debajo del umbral de vigilancia. */
  | 'low_compliance'
  /**
   * Activo y SIN TEMPORADA planificada. No es lo mismo que `no_plan` y hasta ahora no se
   * podía distinguir: `no_plan` mira si hay una sesión el jueves, esto mira si hay una
   * periodización. Alguien puede tener sesiones sueltas puestas a mano y ninguna
   * temporada detrás, y la acción que toca —sentarse a planificarle el ciclo— no es la
   * misma que ponerle una sesión.
   *
   * Se puede levantar desde que `season` viaja en el resumen del roster.
   */
  | 'no_season'
  /** Activo pero sin nada programado por delante. */
  | 'no_plan'
  /** Cuota vencida sin cobrar. */
  | 'payment';

export interface AttentionItem {
  athleteId: string;
  name: string;
  sport: string;
  reason: AttentionReason;
  /** Cifra que justifica el aviso: `+38 %`, `61 %`… `null` cuando el motivo no la tiene. */
  value: string | null;
  level: HealthLevel;
  /** Cuántos motivos MÁS tiene este atleta, aparte del que se pinta. */
  alsoCount: number;
}

/**
 * Gravedad. El orden es de daño físico a daño administrativo: pasarse de carga puede
 * lesionar, no cobrar una cuota no. Cambiar la prioridad de la lista es reordenar este
 * array — nada más depende de él.
 */
const SEVERITY: AttentionReason[] = [
  'overload',
  'risk',
  'low_compliance',
  'no_season',
  'no_plan',
  'payment',
];

const LEVEL_BY_REASON: Record<AttentionReason, HealthLevel> = {
  overload: 'bad',
  risk: 'bad',
  low_compliance: 'bad',
  no_season: 'warn',
  no_plan: 'warn',
  payment: 'warn',
};

/** Todos los motivos que cumple un atleta, ya en orden de gravedad. */
function reasonsFor(athlete: AthleteSummary): AttentionReason[] {
  const found: AttentionReason[] = [];

  if (loadDeviationLevel(athlete.weeklyLoad, athlete.plannedLoad) === 'bad') found.push('overload');
  // `risk` solo aporta cuando la carga NO lo explica ya: si no, el mismo problema
  // ocuparía dos filas diciendo lo mismo con distintas palabras.
  if (athlete.status === 'risk' && !found.includes('overload')) found.push('risk');
  if (compliancePct(athlete.completedSessions, athlete.plannedSessions) < COMPLIANCE_WARN) {
    found.push('low_compliance');
  }
  // Sin temporada. Misma valla que abajo: en pausa o en descanso no tenerla es lo
  // esperado, y perseguir a quien está donde debe estar es cómo se vacía de sentido una
  // lista de avisos.
  if (!athlete.season && (athlete.status === 'active' || athlete.status === 'risk')) {
    found.push('no_season');
  }
  // Solo para quien debería estar entrenando: en descanso o en pausa no tener sesión
  // programada es lo esperado.
  if (!athlete.nextSessionAtUtc && (athlete.status === 'active' || athlete.status === 'risk')) {
    found.push('no_plan');
  }
  if (athlete.paymentOverdue) found.push('payment');

  return found.sort((a, b) => SEVERITY.indexOf(a) - SEVERITY.indexOf(b));
}

function valueFor(athlete: AthleteSummary, reason: AttentionReason): string | null {
  if (reason === 'overload') return formatLoadDeviation(athlete.weeklyLoad, athlete.plannedLoad);
  if (reason === 'low_compliance') {
    return `${compliancePct(athlete.completedSessions, athlete.plannedSessions)} %`;
  }
  return null;
}

/**
 * La lista de trabajo del entrenador: un atleta por fila, el motivo más grave primero.
 * Devuelve vacío cuando no pasa nada, que también es una respuesta —y la pantalla la
 * cuenta como tal en vez de dejar un hueco.
 */
export function buildAttentionList(athletes: AthleteSummary[]): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const athlete of athletes) {
    const [reason, ...resto] = reasonsFor(athlete);
    if (!reason) continue;
    items.push({
      athleteId: athlete.id,
      name: athlete.name,
      sport: athlete.sport,
      reason,
      value: valueFor(athlete, reason),
      level: LEVEL_BY_REASON[reason],
      alsoCount: resto.length,
    });
  }

  // Entre dos atletas con el mismo motivo manda quien tiene más motivos acumulados: dos
  // problemas a la vez es peor que uno, aunque el titular sea el mismo.
  return items.sort((a, b) => {
    const bySeverity = SEVERITY.indexOf(a.reason) - SEVERITY.indexOf(b.reason);
    if (bySeverity !== 0) return bySeverity;
    return b.alsoCount - a.alsoCount;
  });
}
