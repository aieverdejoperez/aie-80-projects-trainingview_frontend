import type { ActivePlanResponse } from '../../seasons/api/contracts/plan-versions.contract';
import { macroColor } from '../../seasons/lib/planning-colors';
import type { ProgrammingDayCell, ProgrammingWeekInfo } from '../components/programming-view-props';

/**
 * Agrega información de los macrociclos y mesociclos a las semanas generadas
 * y calcula el row-span para que las barras fluyan sin interrupción.
 */
export function enrichWeeksWithCycles(
  baseWeeks: ProgrammingDayCell[][],
  activePlan?: ActivePlanResponse | null,
): ProgrammingWeekInfo[] {
  const weeks: ProgrammingWeekInfo[] = baseWeeks.map((days) => {
    let weekMacro: ProgrammingWeekInfo['macro'];
    let weekMeso: ProgrammingWeekInfo['meso'];
    let weekMicroName: string | undefined;

    if (activePlan?.macrocycles) {
      // El jueves (día 3) como representante de la semana
      const thursdayISO = days[3]?.dateISO;
      if (thursdayISO) {
        const macro = activePlan.macrocycles.find(
          (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
        );
        if (macro) {
          const macroIdx = activePlan.macrocycles.indexOf(macro);
          weekMacro = {
            id: macro.id,
            color: macroColor(macroIdx),
            name: macro.name,
            span: 1,
          };

          const meso = macro.mesocycles.find(
            (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
          );
          if (meso) {
            const mesoIdx = macro.mesocycles.indexOf(meso);
            weekMeso = {
              id: meso.id,
              color: macroColor(macroIdx * 5 + mesoIdx),
              name: meso.name,
              span: 1,
            };

            const micro = meso.microcycles.find(
              (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
            );
            if (micro) {
              weekMicroName = micro.name;
            }
          }
        }
      }
    }

    return {
      days,
      macro: weekMacro,
      meso: weekMeso,
      microName: weekMicroName,
    };
  });

  // Segunda pasada: Calcular spans (row-span) para líneas continuas
  let currentMacroStart = 0;
  let currentMesoStart = 0;

  for (let i = 1; i < weeks.length; i++) {
    const curr = weeks[i];
    if (!curr) continue;

    // Spans de Macrociclo
    const currentMacro = weeks[currentMacroStart]?.macro;
    if (curr.macro && currentMacro && curr.macro.id === currentMacro.id) {
      // Continúa el mismo macrociclo
      currentMacro.span += 1;
      curr.macro = undefined; // Se oculta en esta fila porque la primera abarca todo
    } else {
      currentMacroStart = i;
    }

    // Spans de Mesociclo
    const currentMeso = weeks[currentMesoStart]?.meso;
    if (curr.meso && currentMeso && curr.meso.id === currentMeso.id) {
      // Continúa el mismo mesociclo
      currentMeso.span += 1;
      curr.meso = undefined;
    } else {
      currentMesoStart = i;
    }
  }

  return weeks;
}
