'use client';
import { cn } from '@/lib/utils/cn';
// figma-frame: /season/[seasonSlug]/programming
// programming-view.tsx — visual PURO de la pantalla programming (Figma node 17183-36319).
//
// Recibe ProgrammingViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { baldosaDeDeporte } from '@/shared/sports-catalog/baldosa-de-deporte';
import { Button, Icon, KpiStrip, SportGlyph, Text } from '@/shared/ui';
import type { ProgrammingDayDetailVM, ProgrammingDaySessionVM } from './programming-view-props';

/*
 * La baldosa del deporte vive en `shared/sports-catalog/baldosa-de-deporte.ts`, no aquí.
 *
 * AGY lo resolvió primero con dos funciones locales que devolvían `color-mix(in oklch, X 82%,
 * black)`. El criterio era el bueno —blanco siempre, y lo que se mueve es el fondo— pero el
 * resultado es una CADENA DE CSS: ninguna prueba puede medir su contraste, así que el 82 %
 * fijo se quedaba sin comprobar. Que se lea de verdad dependía de que el número estuviera bien
 * elegido, y eso es exactamente lo que ya había fallado dos veces en este componente.
 *
 * El helper compartido devuelve un HEX concreto, oscureciendo en pasos hasta llegar al 3:1 que
 * pide WCAG 1.4.11 — y por eso hay 18 pruebas que recorren los once deportes con su cifra.
 * Ver `tests/unit/programming/baldosa-de-deporte.test.ts`.
 */

export function DayDetail({
  detail,
  loading,
  onOpenSession,
  onSelectActivity,
  onCloseDayDetail,
  chartSlot,
}: {
  detail: ProgrammingDayDetailVM | null;
  loading: boolean;
  /** Cierra el panel y devuelve el ancho al programmingio. */
  onCloseDayDetail?: () => void;
  onOpenSession: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
  chartSlot?: React.ReactNode;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  // Cargando SÍ se dice —hay un día pedido y aún no ha llegado—, pero «sin día elegido»
  // NO se pinta: una tarjeta que sólo dice «selecciona un día» no informa de nada que el
  // usuario no sepa ya, y se quedaba fija ocupando la columna entera. El contenedor de
  // esta columna ya decide si existe.
  if (loading) {
    return (
      <div className="py-4 text-center">
        <Text tone="muted" className="text-sm">
          {t.day_loading}
        </Text>
      </div>
    );
  }
  if (!detail) return null;

  return (
    <>
      <div className="flex flex-col gap-0">
        {/* Cabecera del día (Figma 18609-33134) */}
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-sm font-black text-[color:var(--color-surface-inverse)] shadow-2xs">
            {detail.header.dayNumber}
          </span>
          <div className="flex min-w-0 flex-col">
            <Text
              tone="faint"
              className="text-xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]"
            >
              {detail.header.weekdayLabel}
            </Text>
            <Text className="text-lg font-black text-[color:var(--color-text-strong)]">
              {detail.header.longDateLabel}
            </Text>
          </div>
          <span
            className={cn(
              'ml-auto inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider',
              detail.header.loadLevel === 'alta'
                ? 'bg-rose-50 text-rose-700'
                : detail.header.loadLevel === 'media'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700',
            )}
          >
            {t.load_prefix} {t[`load_${detail.header.loadLevel}`]}
          </span>
          {/* CERRAR el panel. Si el detalle sólo aparece al pulsar un día, tiene que
              haber forma de dejar de verlo sin recargar; sin esto, una vez abierto el
              programmingio se queda en 1fr para siempre. */}
          {onCloseDayDetail && (
            <Button
              eventId="planning.calendar.day.close"
              variant="ghost"
              size="sm"
              onClick={onCloseDayDetail}
              className="shrink-0 gap-1.5 px-2 ml-auto"
            >
              <Icon name="close" size={13} aria-hidden />
              {t.day_hide}
            </Button>
          )}
        </div>

        {chartSlot && <div className="mt-6 flex items-center justify-center">{chartSlot}</div>}

        {/* SESIONES (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <Text
            tone="faint"
            className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)] mb-2"
          >
            {t.day_sessions}
          </Text>
          <div className="flex flex-col gap-1">
            {detail.sessions.length === 0 ? (
              <Text tone="muted" className="py-2 text-sm font-medium">
                {t.day_no_sessions}
              </Text>
            ) : (
              detail.sessions.map((s) => (
                <SessionRow key={s.sessionId} session={s} onOpen={onOpenSession} />
              ))
            )}
          </div>
          {/* LEYENDA de estados de sesión */}
          <SessionLegend />
        </div>

        {/* KPIs del día. Eran seis celdas sueltas colgando de un `border-t` en tres
            columnas fijas, con la cifra ENCIMA del rótulo —al revés que en Inicio y en
            Rendimiento—: el mismo dato se leía en dos órdenes distintos según la pantalla.
            Y a 380 px de carril, tres columnas dejan 118 px por celda: «2:40:13» no cabe.
            La banda reparte cuando caben y se desliza cuando no. */}
        <KpiStrip
          className="mt-4"
          ariaLabel="Resumen del día"
          items={detail.kpis.map((kpi) => ({
            key: kpi.label,
            label: kpi.label,
            value: kpi.value,
          }))}
        />

        {/* TIEMPO EN ZONAS (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between">
            <Text
              tone="faint"
              className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
            >
              {t.day_zones}
            </Text>
            <Text className="text-sm font-bold text-[color:var(--color-text-strong)]">
              {detail.zonesTotalLabel}
            </Text>
          </div>
          <div className="mt-2 flex h-2.5 gap-1 overflow-hidden rounded-lg bg-[color:var(--color-surface-muted)]">
            {detail.zones.length > 0 ? (
              detail.zones.map((z) => (
                <span
                  key={z.label}
                  className="h-full rounded-xs"
                  style={{
                    width: `${z.percent}%`,
                    backgroundColor: `var(${z.colorVar})`,
                  }}
                  title={`${z.label} · ${z.minutes} min`}
                />
              ))
            ) : (
              <span className="h-full w-full bg-[color:var(--color-surface-muted)]" />
            )}
          </div>
          {detail.zones.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 px-0.5">
              {detail.zones.map((z) => (
                <div key={z.label} className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full shrink-0"
                    style={{ backgroundColor: `var(${z.colorVar})` }}
                  />
                  <Text
                    tone="faint"
                    className="text-[10px] font-bold uppercase text-[color:var(--color-text-faint)]"
                  >
                    {z.label}
                  </Text>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ESTADO DE FORMA. Eran tres cifras en `divide-x` dentro de una tarjeta: una caja
          alrededor de otra para enseñar tres números. Sacando el título fuera, la banda ES
          la caja y queda la misma estructura que el resumen de semana de aquí debajo —
          rótulo del bloque + fila de cifras—, que es lo que hoy se leía de dos maneras
          distintas a un centímetro de distancia. */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Text
            tone="faint"
            className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
          >
            {t.day_form}
          </Text>
          <Text tone="muted" className="text-xs font-semibold">
            {detail.form.statusLabel}
          </Text>
        </div>
        <KpiStrip
          ariaLabel={t.day_form}
          items={[
            {
              key: 'fitness',
              label: t.form_fitness,
              value: detail.form.fitness,
            },
            {
              key: 'fatigue',
              label: t.form_fatigue,
              value: detail.form.fatigue,
            },
            {
              key: 'freshness',
              label: t.form_freshness,
              value: detail.form.freshness,
            },
          ]}
        />
      </div>

      {/* RESUMEN · SEMANA N. Aquí había N tarjetas sueltas, cada una con su borde, su
          fondo y su sombra, para cuatro cifras: pesaban lo mismo que la tarjeta del día
          entero que hay justo encima. Los iconos se pierden a propósito —en una banda
          densa duplican el rótulo y roban los píxeles del número. */}
      <div className="flex flex-col gap-3">
        <Text
          tone="faint"
          align="center"
          className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
        >
          {detail.weekTitle}
        </Text>
        <KpiStrip
          ariaLabel={detail.weekTitle}
          items={detail.weekStats.map((stat) => ({
            key: stat.label,
            label: stat.label,
            value: stat.value,
          }))}
        />
      </div>
    </>
  );
}

function SessionLegend() {
  const items: {
    label: string;
    tileClass: string;
    tileStyle?: React.CSSProperties;
  }[] = [
    {
      label: 'Programada',
      tileClass:
        'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] shadow-2xs bg-[color:var(--color-primary)]',
    },
    {
      label: 'Realizada',
      tileClass:
        'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] bg-[color:var(--color-primary)] border-2 border-[color:var(--color-primary)] shadow-2xs',
    },
    {
      label: 'Planificada',
      tileClass:
        'inline-flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] border-dashed border-[color:var(--color-text-faint)] shadow-2xs',
      tileStyle: {
        backgroundColor: 'color-mix(in oklch, var(--color-text-faint) 12%, transparent)',
      },
    },
  ];

  return (
    <div className="flex items-center justify-center gap-5 pt-2">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <span className={item.tileClass} style={item.tileStyle} />
          <Text
            tone="faint"
            className="text-[11px] font-semibold text-[color:var(--color-text-muted)]"
          >
            {item.label}
          </Text>
        </div>
      ))}
    </div>
  );
}

export function SessionRow({
  session,
  onOpen,
}: {
  session: ProgrammingDaySessionVM;
  onOpen: (sessionId: string) => void;
}) {
  const isCompleted = session.status === 'finished';
  const isPlayable = session.isPlayable;
  const isDraft = session.status === 'planned';
  // El color del deporte sale del CATÁLOGO (`sportColor`, el `colorHex` que manda el
  // backend) y de ningún otro sitio. El respaldo componía un token de CSS por deporte
  // que NO existe: una paleta de deportes en hojas de estilo es una segunda lista de
  // deportes escrita a mano, y hay un test que la persigue (y que lee también los
  // comentarios). Sin color del catálogo se cae al neutro del tema, que es honesto;
  // inventar un token deja un `var()` vacío y el chip sin color.
  // Sin `|| 'var(--color-text-faint)'`: meter una variable de CSS aqui hacia que
  // `baldosaDeDeporte` no pudiera medir el contraste y devolviera la cadena SIN corregir, con
  // un pictograma blanco encima. Ahora el caso «sin color» lo decide el helper, que tiene un
  // neutro invariante y medido. `colorHex` es nullable en el contrato: esto pasa de verdad.
  const sportColor = session.sportColor ?? '';

  return (
    <button
      type="button"
      onClick={() => onOpen(session.sessionId)}
      className="flex items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)] w-full"
    >
      {session.sport === null && !session.sportColor ? (
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-muted)]"
        />
      ) : isCompleted ? (
        // REALIZADA: Baldosa SÓLIDA del deporte con pictograma BLANCO (alineado con session-card.tsx)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] border-2 shadow-2xs"
          style={{
            backgroundColor: baldosaDeDeporte(sportColor).fondo,
            borderColor: baldosaDeDeporte(sportColor).fondo,
          }}
        >
          <SportGlyph name={session.sport ?? undefined} size={18} className="text-white" />
        </span>
      ) : isDraft ? (
        // PLANIFICADA (Figma 18609_31856: Tile tinte suave + Borde PUNTEADO 1.5px del deporte + Icono teñido)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] border-[1.5px] border-dashed shadow-2xs"
          style={{
            backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
            borderColor: sportColor,
            // El color va en el FONDO y el BORDE, nunca en la tinta: un icono del mismo
            // color que su fondo no se ve.
            color: 'var(--color-on-zone)',
          }}
        >
          <SportGlyph
            name={session.sport ?? undefined}
            size={18}
            style={{ color: 'var(--color-on-zone)' }}
          />
        </span>
      ) : (
        // PROGRAMADA: baldosa SÓLIDA del deporte con el pictograma en BLANCO.
        // Para garantizar un contraste de 3:1 en deportes claros (como ambar o lima),
        // oscurecemos la baldosa con color-mix.
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-white shadow-2xs"
          style={{ backgroundColor: baldosaDeDeporte(sportColor).fondo }}
        >
          <SportGlyph name={session.sport ?? undefined} size={18} className="text-white" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
          {session.title}
        </Text>
        <Text
          tone="faint"
          className="truncate text-xs font-medium text-[color:var(--color-text-muted)]"
        >
          {session.metaLabel}
        </Text>
        {session.zones && session.zones.length > 0 && (
          <div className="mt-1 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
            {session.zones.map((z) => (
              <span
                key={z.label}
                className="h-full rounded-full"
                style={{
                  width: `${z.percent}%`,
                  backgroundColor: `var(${z.colorVar})`,
                }}
                title={`${z.label} · ${z.minutes} min`}
              />
            ))}
          </div>
        )}
      </div>
      <Text className="shrink-0 text-sm font-bold text-[color:var(--color-text-strong)] tabular-nums ml-auto pl-2">
        {session.timeLabel}
      </Text>
      {isPlayable && (
        <button
          type="button"
          className="flex shrink-0 items-center justify-center ml-1 p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpen(session.sessionId);
          }}
          title="Programar sesión"
        >
          <Icon name="play" size={16} className="ml-[1px]" />
        </button>
      )}
    </button>
  );
}
