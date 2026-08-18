'use client';

// figma-frame: /social-training/events
// events-view.tsx — visual PURO de social-training/events. Recibe EventsViewProps; NO
// importa runtime de api/ (B8). v0 estructura-antes-de-mockup: Laurent refina contra
// el contrato. Tipos del contrato permitidos vía `import type`.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { EventType } from '../api/contracts/events.contract';
import type { EventsViewProps } from './events-view-props';

const TYPE_LABEL: Record<EventType, string> = {
  race: 'Carrera',
  group_session: 'Sesión de grupo',
  clinic: 'Clínica',
};

// Formateo de fecha estable y legible (es-ES) sin depender del locale del runtime.
const DATE_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** ISO UTC → fecha legible; devuelve el ISO crudo si no parsea. */
function formatStartAt(startAtUtc: string): string {
  const date = new Date(startAtUtc);
  if (Number.isNaN(date.getTime())) return startAtUtc;
  return DATE_FORMATTER.format(date);
}

export function EventsView({ events, loading, error, pendingId, onRsvp }: EventsViewProps) {
  return (
    <div data-page-id="PAGE-R026-Events" data-figma-frame="R026" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Social Training
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R026
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Eventos
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          Carreras, sesiones de grupo y clínicas cercanas. Apúntate y nos vemos allí.
        </p>
      </header>

      {loading ? (
        <EventsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar los eventos. Reintenta en unos segundos.
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          Aún no hay eventos próximos.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {events.map((event) => (
            <li key={event.id}>
              <Card>
                <CardBody className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                    <Icon name="event" size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-base font-semibold text-[color:var(--color-text)]">
                        {event.name}
                      </span>
                      <Pill tone={event.attending ? 'success' : 'neutral'} variant="outline">
                        {TYPE_LABEL[event.type]}
                      </Pill>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[color:var(--color-text-muted)]">
                      {formatStartAt(event.startAtUtc)}
                      {event.location ? ` · ${event.location}` : ''} · {event.attendeeCount}{' '}
                      {event.attendeeCount === 1 ? 'asistente' : 'asistentes'}
                    </div>
                  </div>
                  <Button
                    eventId="social.events.rsvp"
                    eventProps={{
                      type: event.type,
                      attending: !event.attending,
                    }}
                    variant={event.attending ? 'ghost' : 'primary'}
                    size="sm"
                    loading={pendingId === event.id}
                    onClick={() => onRsvp(event)}
                  >
                    {event.attending ? 'Cancelar' : 'Apuntarse'}
                  </Button>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EventsSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
