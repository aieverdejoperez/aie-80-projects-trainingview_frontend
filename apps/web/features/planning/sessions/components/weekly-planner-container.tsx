'use client';

import { WeeklyPlannerView } from './weekly-planner-view';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

// Contenedor fino: hoy la página resuelve las sesiones y las pasa por props; cuando
// exista el contrato real de sesiones semanales, la query react-query vivirá aquí.
export function WeeklyPlannerContainer(props: WeeklyPlannerViewProps) {
  return <WeeklyPlannerView {...props} />;
}
