'use client';

// figma-frame: /social-training/events
//
// «Quedadas» — Figma S10 (19154:7922) y 5i «Salida grupal · detalle».
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTABA MAL
//
// · TODO CENTRADO, como en clubes y rutas: una lista centrada se lee como un cartel.
// · EL MISMO MEGÁFONO para las cinco quedadas, cuando el contrato trae su `sport`.
// · «APUNTARSE» en mayúsculas sostenidas.
// · Las pasadas y las próximas MEZCLADAS en la misma lista, sin distinguirlas. Una
//   quedada que ya ha ocurrido con un botón «Apuntarse» al lado es una promesa falsa.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO SE PINTA
//
// El 5i dibuja el detalle de una salida: descripción, organizador, ruta asociada, punto de
// encuentro en un mapa y los avatares de quien va. El contrato es `.strict()` y trae
// EXACTAMENTE `id, name, sport, startAtUtc, location, attendeeCount, attending, type`.
// Nada de eso existe, así que nada de eso se dibuja.

import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { TarjetaQuedada } from '../../components/tarjetas-descubrir';
import type { EventsViewProps } from './events-view-props';

/** Nunca se llama: `soloLectura` no pinta accion. Existe para no dejar un bloque vacio. */
function onRsvp2(): void {
  throw new Error('una quedada ya pasada no admite apuntarse');
}

export function EventsView({ events, loading, error, pendingId, onRsvp }: EventsViewProps) {
  // Las pasadas van aparte. El orden que llega no está garantizado, así que se ordena:
  // las próximas de más cerca a más lejos, y las pasadas de más reciente a más antigua.
  const ahora = Date.now();
  const getMs = (e: EventsViewProps['events'][number]) => new Date(e.startAtUtc).getTime();
  const proximas = events
    .filter((e) => {
      return getMs(e) >= ahora;
    })
    .sort((a, b) => getMs(a) - getMs(b));
  const pasadas = events
    .filter((e) => {
      return getMs(e) < ahora;
    })
    .sort((a, b) => getMs(b) - getMs(a));

  return (
    <div data-page-id="PAGE-R026-events" data-figma-frame="S10" className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Text
          as="h1"
          size="3xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          Quedadas
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          Carreras, salidas de grupo y clínicas. Apuntarte no cambia tu plan de entrenamiento: es
          sólo decir que vas.
        </Text>
      </header>

      {loading ? (
        <Esqueleto />
      ) : error ? (
        <Caja>
          <WidgetVacio
            icono="alert-triangle"
            titulo="Las quedadas no han cargado"
            instruccion="No se ha perdido nada. Vuelve a cargar la página y seguirán donde estaban."
          />
        </Caja>
      ) : events.length === 0 ? (
        <Caja>
          <WidgetVacio
            icono="calendar"
            titulo="No hay ninguna quedada prevista"
            instruccion="Cuando alguien organice una salida, una carrera o un entreno en grupo lo verás aquí con su fecha, su sitio y quién se ha apuntado."
          />
        </Caja>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <EncabezadoSeccion titulo="Próximas" />
            {proximas.length === 0 ? (
              <Caja>
                <WidgetVacio
                  icono="calendar"
                  titulo="Ninguna por delante"
                  instruccion="Todas las quedadas que hay ya han pasado. Cuando alguien organice una nueva aparecerá aquí."
                />
              </Caja>
            ) : (
              <Rejilla>
                {proximas.map((e) => (
                  <TarjetaQuedada
                    key={e.id}
                    quedada={e}
                    ocupado={pendingId === e.id}
                    onApuntarse={() => onRsvp(e)}
                  />
                ))}
              </Rejilla>
            )}
          </section>

          {pasadas.length > 0 ? (
            <section className="flex flex-col gap-3">
              <EncabezadoSeccion titulo="Ya pasadas" />
              {/* Apagadas y SIN botón: una quedada que ya ocurrió con un «Apuntarse» al
                  lado es una promesa falsa. Se conservan porque saber a cuáles fuiste es
                  parte de lo que se viene a mirar. */}
              <div className="opacity-60">
                <Rejilla>
                  {pasadas.map((e) => (
                    <TarjetaQuedada key={e.id} quedada={e} soloLectura onApuntarse={onRsvp2} />
                  ))}
                </Rejilla>
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function Rejilla({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

function Caja({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      {children}
    </div>
  );
}

function Esqueleto() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-40 animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </div>
  );
}
