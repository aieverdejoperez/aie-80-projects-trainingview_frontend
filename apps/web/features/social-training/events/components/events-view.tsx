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

import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { EncabezadoSeccion, Text, WidgetVacio } from '@/shared/ui';
import { useState } from 'react';
import { TarjetaQuedada } from '../../components/tarjetas-descubrir';
import type { EventsViewProps } from './events-view-props';

/** Nunca se llama: `soloLectura` no pinta accion. Existe para no dejar un bloque vacio. */
function onRsvp2(): void {
  throw new Error('una quedada ya pasada no admite apuntarse');
}

/**
 * Una pastilla de filtro — `19154:7922`, 26 px de alto.
 *
 * La activa va en LIMA CON TINTA OSCURA, nunca verde sobre verde: es la regla de color del
 * proyecto y aquí el fondo lima exige `--color-on-primary`.
 */
function PastillaDeFiltro({
  activo,
  onClick,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      data-event-id="social.community.scope"
      className={cn(
        'inline-flex h-[26px] items-center rounded-[var(--radius-pill)] px-3 text-2xs font-semibold transition-colors',
        activo
          ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
          : 'border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      {children}
    </button>
  );
}

export function EventsView({ events, loading, error, pendingId, onRsvp }: EventsViewProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);

  // ── FILTROS, como el nodo (`19154:7922`) ────────────────────────────────────
  //
  // El Figma pone una fila de pastillas: «Todas · De mi club · De quien sigo · Ciclismo ·
  // Correr · Nadar». Aquí se ofrecen las que se pueden cumplir de verdad:
  //
  //   · POR DEPORTE — `sport` está en el contrato, y sólo se ofrece un deporte si hay al
  //     menos una quedada suya. Una pastilla que siempre filtra a cero es peor que no
  //     tenerla: parece que la pantalla está rota.
  //   · «MIS QUEDADAS» — sale de `attending`, que también está.
  //
  // «De mi club» y «De quien sigo» NO se pintan: una quedada no dice de qué club es, y no
  // hay lista de a quién sigo en ningún endpoint. Se dice aquí en vez de dibujar dos
  // pastillas que no podrían filtrar nada.
  const [filtro, setFiltro] = useState<string>('todas');

  const deportesConQuedada = [...new Set(events.map((e) => e.sport))].sort();
  const mias = events.filter((e) => e.attending).length;

  const visibles = events.filter((e) => {
    if (filtro === 'todas') return true;
    if (filtro === 'mias') return e.attending;
    return e.sport === filtro;
  });

  // Las pasadas van aparte. El orden que llega no está garantizado, así que se ordena:
  // las próximas de más cerca a más lejos, y las pasadas de más reciente a más antigua.
  const ahora = Date.now();
  const getMs = (e: EventsViewProps['events'][number]) => new Date(e.startAtUtc).getTime();
  const proximas = visibles
    .filter((e) => {
      return getMs(e) >= ahora;
    })
    .sort((a, b) => getMs(a) - getMs(b));
  const pasadas = visibles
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
          {t.quedadas_titulo}
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
          {t.quedadas_intro}
        </Text>
      </header>

      {/* LA FILA DE FILTROS (`19154:7922`). Sólo cuando hay algo que filtrar: con una
			    quedada, seis pastillas son ruido. */}
      {!loading && !error && events.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.filtro_quedadas_etiqueta}>
          <PastillaDeFiltro activo={filtro === 'todas'} onClick={() => setFiltro('todas')}>
            {t.filtro_todas}
          </PastillaDeFiltro>
          {mias > 0 ? (
            <PastillaDeFiltro activo={filtro === 'mias'} onClick={() => setFiltro('mias')}>
              Mis quedadas · {mias}
            </PastillaDeFiltro>
          ) : null}
          {deportesConQuedada.map((d) => (
            <PastillaDeFiltro key={d} activo={filtro === d} onClick={() => setFiltro(d)}>
              {sportLabelForCode(d) ?? d}
            </PastillaDeFiltro>
          ))}
        </div>
      ) : null}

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
