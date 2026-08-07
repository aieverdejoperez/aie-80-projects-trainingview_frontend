'use client';

// GroupSubjectNotice — lo que se enseña cuando el sujeto es un GRUPO.
//
// Agregar la temporada de N atletas en una sola vista (¿qué es "el plan" de 42
// personas?) es una decisión de producto que este paso no resuelve. Lo que NO se
// puede hacer mientras tanto es lo que hacía la app hasta ahora: seguir pintando
// los datos del usuario autenticado. Un entrenador que pulsa "Triatlón Élite" y ve
// su propio calendario no tiene forma de saber que está mirando lo que no ha
// pedido — un vacío explicado es peor experiencia pero mejor información.
//
// Vive en `lib/coaching/` y no en una feature porque lo consumen tres pantallas de
// `features/planning/*` (calendario, plan y sesiones) y una feature no puede
// importar de otra (guard B1); duplicarlo tres veces sería garantizar que las tres
// copias acaben diciendo cosas distintas.

import { Text } from '@/shared/ui';

export interface GroupSubjectNoticeProps {
  /** Qué pantalla lo dice, para que el mensaje no sea genérico. */
  screen: string;
}

export function GroupSubjectNotice({ screen }: GroupSubjectNoticeProps) {
  return (
    <div
      role="status"
      className="flex min-h-[240px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-[color:var(--color-border)] p-8 text-center"
    >
      <Text weight="semibold">Vista de grupo en preparación</Text>
      <Text tone="muted" size="sm" className="max-w-md">
        {screen} todavía no sabe agregar a todos los miembros de un grupo. Elige un atleta del
        carril para ver su temporada.
      </Text>
    </div>
  );
}
