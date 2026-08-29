import { cn } from '@/lib/utils/cn';
import type { WeeklyPlannerViewProps } from '../weekly-planner-view-props';

const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function DayBarsChart({
  weekDays,
  sessions,
  todayIndex,
}: {
  weekDays?: { dayNumber: number; load?: number }[];
  sessions?: WeeklyPlannerViewProps['sessions'];
  todayIndex: number;
}) {
  /* CÁLCULO DE LAS BARRAS — qué estaba mal y cómo se calcula ahora.
   *
   * Antes: `Math.min(Math.max(Math.round((load / 120) * 38), 10), 42)`.
   *   1) La referencia era FIJA (120 Load): cualquier día por encima de ~133 saturaba, así
   *      que un día de 120 y otro de 155 se dibujaban igual de altos. El gráfico dejaba de
   *      informar justo en las semanas cargadas.
   *   2) El suelo de 10px se aplicaba también con `load = 0` si el día tenía alguna sesión
   *      → barra bien visible en un día SIN carga. De ahí el "a veces está lleno y no hay
   *      nada".
   *
   * Ahora la escala es RELATIVA al día de más carga de la semana: el pico llena la barra y
   * el resto se lee en proporción real. Y la altura sale de la carga (Load), no de "tener
   * algo": sin Load no hay barra, sólo la marca de día vacío.
   */
  const BAR_MAX_PX = 42; // tope dentro del contenedor de 44px
  const BAR_MIN_PX = 6; // día con carga muy baja: visible, pero claramente pequeño
  const BAR_EMPTY_PX = 3; // día sin carga (Figma 18869:31580)

  const perDay = WEEKDAY_SHORT.map((_, i) => {
    const daySessions = sessions?.filter((s) => s.dayIndex === i) ?? [];
    // La carga del día viene del ViewModel de la semana; si no la trae, se suma la de sus
    // sesiones. `?? ` y no `||`: un 0 real es un dato, no un "falta el dato".
    const fromSessionsCardio = daySessions.reduce((acc, s) => acc + (s.load ?? 0), 0);
    const load = weekDays?.[i]?.load ?? fromSessionsCardio;
    return { load, sessionCount: daySessions.length };
  });
  const weekMaxLoadCardio = perDay.reduce((max, day) => Math.max(max, day.load), 0);

  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Bars */}
      <div className="flex items-end gap-2.5 h-[44px]">
        {WEEKDAY_SHORT.map((label, i) => {
          const { load: dayLoadCardio, sessionCount } = perDay[i] ?? {
            load: 0,
            sessionCount: 0,
          };
          const hasLoad = dayLoadCardio > 0 && weekMaxLoadCardio > 0;
          const hasContent = hasLoad || sessionCount > 0;
          const h = hasLoad
            ? Math.max(Math.round((dayLoadCardio / weekMaxLoadCardio) * BAR_MAX_PX), BAR_MIN_PX)
            : // Hay sesiones pero sin Load calculado: se marca con el mínimo, no con 10px.
              sessionCount > 0
              ? BAR_MIN_PX
              : BAR_EMPTY_PX;
          const isToday = i === todayIndex;

          return (
            <div
              key={label}
              title={`${label}: ${dayLoadCardio} Load`}
              className={cn(
                'w-[22px] rounded-[3px] transition-all duration-300 hover:scale-y-110 origin-bottom',
                // Figma 18869:31568-31592 — la barra de hoy es onyx, el resto gris
                // neutro; el día sin carga usa el gris más claro. El lima NO se usa
                // en este gráfico (solo en la columna del día y en la barra de fase).
                isToday
                  ? 'bg-[color:var(--color-text-strong)]'
                  : hasContent
                    ? 'bg-[color:var(--color-border)]'
                    : 'bg-[color:var(--color-border-soft)]',
              )}
              style={{
                height: `${h}px`,
              }}
            />
          );
        })}
      </div>
      {/* Labels */}
      <div className="flex gap-2.5">
        {WEEKDAY_SHORT.map((label, i) => (
          <span
            key={label}
            className={cn(
              // Figma 18869:31569-31593, con la letra un punto más grande de lo que marca
              // el diseño (12px en vez de 10,5) porque a tamaño real no se leía.
              'w-[22px] text-center text-xs font-semibold',
              i === todayIndex
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-label)]',
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
