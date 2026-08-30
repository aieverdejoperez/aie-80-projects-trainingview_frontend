'use client';

// «Tienes temporadas, pero ninguna está activa» — la tarjeta que cierra el callejón.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTO ARREGLA, MEDIDO EL 30-08-2026
//
// Laurent tenía una temporada creada y el inicio le enseñaba un hueco. La cadena:
//
//   · Una temporada nace en `borrador` .................. `TrainingEfModels.cs:44`
//   · El inicio sólo pinta la que está en `activa` ...... `GetTrainingOverview.cs:34,160`
//   · El hueco decía «ábrela y actívala»
//   · **Esa acción no existía en ninguna pantalla.** El endpoint está
//     (`PATCH season/{id}/status`), el contrato está, el hook `useSetSeasonStatusMutation`
//     está — y ni un solo `.tsx` del repo lo llamaba. El menú que la ofrecía vive en
//     `seasons-view.tsx`, que no renderiza nadie: la ruta de temporadas monta el creador.
//
// Se le pedía a alguien que hiciera algo que la aplicación no le dejaba hacer, y encima en
// la única pantalla donde iba a leerlo. Ahora el botón está aquí, donde se descubre el
// problema, y hace la llamada de verdad.
//
// LAS COMPLETADAS Y LAS ARCHIVADAS SE LISTAN PERO NO SE ACTIVAN. Salen para que se vea que
// existen —si no, «no tienes ninguna activa» con tres temporadas en pantalla es
// desconcertante— pero activar una temporada terminada no es lo que nadie quiere hacer
// desde el inicio: eso se decide en su pantalla, mirándola.

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Text } from '@/shared/ui';
import { Card, CardHeader } from './_piezas';

export interface TemporadaActivable {
  id: string;
  name: string;
  estado: string;
  activable: boolean;
}

export interface TemporadasSinActivarProps {
  temporadas: TemporadaActivable[];
  activandoId: string | null;
  onActivar?: (id: string) => void;
}

export function TemporadasSinActivar({
  temporadas,
  activandoId,
  onActivar,
}: TemporadasSinActivarProps) {
  const cuantas = temporadas.length;

  return (
    <Card>
      <CardHeader title="Temporada" />
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-start gap-2.5">
          <span
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-warn-soft)] text-[color:var(--color-warn-strong)]"
            aria-hidden
          >
            <Icon name="flag" size={15} />
          </span>
          <Text as="p" size="xs" tone="muted" className="min-w-0 flex-1">
            {cuantas === 1
              ? 'Tienes una temporada creada y todavía no está activa.'
              : `Tienes ${cuantas} temporadas creadas y ninguna está activa.`}{' '}
            El inicio sólo enseña la activa. Actívala y aparecerá aquí con sus fases.
          </Text>
        </div>

        <ul className="flex flex-col gap-2">
          {temporadas.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
            >
              <div className="flex min-w-0 flex-1 flex-col">
                <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                  {t.name}
                </Text>
                <Text as="span" size="xs" tone="faint">
                  {t.estado}
                </Text>
              </div>
              {t.activable ? (
                <Button
                  eventId="planning.season.row_menu.open"
                  size="sm"
                  loading={activandoId === t.id}
                  disabled={!onActivar}
                  onClick={() => onActivar?.(t.id)}
                  className="h-[28px] px-3 text-2xs normal-case"
                >
                  Activar
                </Button>
              ) : null}
            </li>
          ))}
        </ul>

        <Link
          href={ROUTES.app.season.seasons()}
          data-event-id="planning.season.row_menu.open"
          className="text-xs font-semibold text-[color:var(--color-olive)] underline-offset-2 hover:underline"
        >
          Ver mis temporadas
        </Link>
      </div>
    </Card>
  );
}
