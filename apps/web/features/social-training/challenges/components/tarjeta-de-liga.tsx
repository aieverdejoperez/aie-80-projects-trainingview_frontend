'use client';

// LA LIGA — Figma S7, bloque `19150:7779` (1000 × 237).
//
// ─────────────────────────────────────────────────────────────────────────────
// LAS TRES PARTES DEL NODO, Y LO QUE HACE CADA UNA
//
//   B1 · Cabecera (`19150:7780`) — trofeo, «División Plata · Grupo Balears», «Jornada 3
//        de 4», la frase de qué cuenta, y a la derecha tres píldoras: cómo voy, cuánto
//        queda y salir.
//   B2 · Tres tramos (`19150:7803`) — quién asciende, quién se mantiene, quién baja. Con
//        sus plazas, su rango de puestos, las caras de quien está dentro y una nota.
//   B3 · Pie (`19150:7853`) — cuándo se recalcula, qué NO cuenta, y la tabla completa.
//
// ─────────────────────────────────────────────────────────────────────────────
// DOS DECISIONES DE DISEÑO QUE NO SE VEN
//
// 1. EL ARO LIMA MARCA DÓNDE ESTÁS, y es lo único de la tarjeta que lo hace en el propio
//    dibujo. Sin él hay que leer tres cajas para encontrarte.
//
// 2. «VER LA TABLA COMPLETA» DESPLIEGA, NO NAVEGA. La tabla son 20 filas y ya viajan en la
//    respuesta: mandar a otra pantalla a por un dato que ya está aquí es hacer esperar por
//    nada, y además obliga a inventarse una ruta que no existe.
//
// REGLA DE COLOR: el tramo que asciende va en lima PÁLIDO con tinta OLIVA, nunca lima sobre
// lima. El que baja, en rojo suave con tinta roja. El del medio es el único blanco.

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { Button, Text } from '@/shared/ui';
import { useState } from 'react';
import type {
  League,
  LeagueMember,
  LeagueTier,
  LeagueTierNote,
} from '../api/contracts/league.contract';
import { NOMBRE_DIVISION, cantidadDeLiga, diaDeLaSemana } from '../lib/liga';

export interface TarjetaDeLigaProps {
  liga: League;
  saliendo: boolean;
  onSalir: () => void;
}

export function TarjetaDeLiga({ liga, saliendo, onSalir }: TarjetaDeLigaProps) {
  const [tablaAbierta, setTablaAbierta] = useState(false);

  return (
    <section
      data-component-id="CMP-S7-Liga"
      data-figma-frame="19150:7779"
      className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-4"
      aria-label="Tu liga"
    >
      <Cabecera liga={liga} saliendo={saliendo} onSalir={onSalir} />

      {/* B2 · LOS TRES TRAMOS. En el nodo van en fila de tres; en el móvil se apilan y
			    EL TUYO SUBE EL PRIMERO —`order-first`—, porque en 360 px lo que no se ve sin
			    desplazar es como si no estuviera, y lo que abres a mirar es dónde estás. */}
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {liga.tiers.map((tramo) => (
          <Tramo key={tramo.kind} tramo={tramo} metrica={liga.metric} />
        ))}
      </div>

      {/* B3 · EL PIE (`19150:7853`) */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <Icon
          name="help"
          size={13}
          className="shrink-0 text-[color:var(--color-text-faint)]"
          aria-hidden
        />
        <Text as="p" size="xs" tone="muted" className="min-w-0 flex-1">
          La liga se recalcula cada {diaDeLaSemana(liga.recalcWeekday)}. Solo cuentan las salidas
          que publicas: si guardas una en privado, no suma aquí.
        </Text>
        <button
          type="button"
          onClick={() => setTablaAbierta((v) => !v)}
          aria-expanded={tablaAbierta}
          data-event-id="social.community.scope"
          className="inline-flex h-[25px] shrink-0 items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          {tablaAbierta ? 'Cerrar la tabla' : 'Ver la tabla completa'}
          <Icon name={tablaAbierta ? 'chevron-up' : 'chevron-down'} size={12} />
        </button>
      </div>

      {tablaAbierta ? <Tabla liga={liga} /> : null}
    </section>
  );
}

// ── B1 · La cabecera ─────────────────────────────────────────────────────────

function Cabecera({ liga, saliendo, onSalir }: TarjetaDeLigaProps) {
  return (
    <div className="flex flex-wrap items-start gap-3">
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
        aria-hidden
      >
        <Icon name="trophy" size={20} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Text as="h3" size="lg" weight="bold" tone="strong" family="display">
            División {NOMBRE_DIVISION[liga.division]} · {liga.groupName}
          </Text>
          <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-muted)]">
            Jornada {liga.matchday.current} de {liga.matchday.total}
          </span>
        </div>
        <Text as="p" size="xs" tone="muted">
          {liga.size} personas de tu nivel. {textoDeLaMetrica(liga)}
        </Text>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* LIMA PÁLIDO CON TINTA OLIVA. Lima puro de fondo con verde encima sería
				    ilegible; el fondo suave es lo que deja leer el oliva. */}
        <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-olive)]">
          Vas {liga.myRank}º de {liga.size}
        </span>
        <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-warn-soft)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-warn-strong)]">
          {liga.daysLeft === 0 ? 'Último día' : `Quedan ${liga.daysLeft} días`}
        </span>
        {liga.canLeave ? (
          <Button
            eventId="social.community.scope"
            variant="ghost"
            size="sm"
            loading={saliendo}
            onClick={onSalir}
            className="h-[25px] border border-[color:var(--color-card-border)] px-3 text-2xs normal-case"
          >
            Salir de la liga
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** «Suma kilómetros publicados de cualquier deporte», con sus tres variantes reales. */
function textoDeLaMetrica(liga: League): string {
  const que =
    liga.metric === 'distance'
      ? 'Suma kilómetros publicados'
      : liga.metric === 'elevation'
        ? 'Suma desnivel publicado'
        : 'Suma días con salida publicada';
  const donde = liga.sportScope?.length
    ? `de ${liga.sportScope.length} deportes.`
    : 'de cualquier deporte.';
  return `${que} ${donde}`;
}

// ── B2 · Un tramo ────────────────────────────────────────────────────────────

const TONO_TRAMO = {
  promote: {
    caja: 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]',
    rotulo: 'text-[color:var(--color-olive)]',
  },
  stay: {
    caja: 'border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]',
    rotulo: 'text-[color:var(--color-text-muted)]',
  },
  relegate: {
    caja: 'border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger-soft)]',
    rotulo: 'text-[color:var(--color-danger)]',
  },
} as const;

function Tramo({
  tramo,
  metrica,
}: {
  tramo: LeagueTier;
  metrica: League['metric'];
}) {
  const tono = TONO_TRAMO[tramo.kind];
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-[var(--radius-lg)] border p-3',
        tono.caja,
        tramo.containsMe ? 'order-first md:order-none' : null,
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <Text
          as="p"
          size="xs"
          weight="semibold"
          className={cn('uppercase tracking-[0.06em]', tono.rotulo)}
        >
          {tramo.label}
        </Text>
        <Text as="span" size="xs" weight="semibold" tone="faint">
          {tramo.slots} {tramo.slots === 1 ? 'plaza' : 'plazas'}
        </Text>
      </div>

      <Text as="p" size="xs" weight="semibold" tone="strong">
        {tramo.kind === 'relegate'
          ? `Últimos ${tramo.slots}`
          : `Puestos ${tramo.rangeFrom} a ${tramo.rangeTo}`}
        {tramo.containsMe ? ' · tú estás aquí' : ''}
      </Text>

      <PilaDeCaras miembros={tramo.members} sobran={tramo.overflowCount} />

      <Text as="p" size="xs" tone="muted">
        <NotaDelTramo nota={tramo.note} metrica={metrica} />
      </Text>
    </div>
  );
}

function NotaDelTramo({
  nota,
  metrica,
}: {
  nota: LeagueTierNote;
  metrica: League['metric'];
}) {
  if (nota.kind === 'leader')
    return <>{`${nota.name} lleva ${cantidadDeLiga(nota.value, metrica)}`}</>;
  if (nota.kind === 'gap')
    return <>{`Te faltan ${cantidadDeLiga(nota.value, metrica)} para el ${nota.targetRank}º`}</>;
  return <>{nota.text}</>;
}

function PilaDeCaras({
  miembros,
  sobran,
}: {
  miembros: LeagueMember[];
  sobran: number;
}) {
  return (
    <div className="flex items-center">
      {miembros.map((m) => (
        <Cara key={m.id} miembro={m} />
      ))}
      {sobran > 0 ? (
        <span
          className="-ml-[6px] flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-text-faint)] text-[10px] font-bold text-white"
          aria-label={`y ${sobran} más`}
        >
          +{sobran}
        </span>
      ) : null}
    </div>
  );
}

function Cara({ miembro }: { miembro: LeagueMember }) {
  return (
    <span
      // EL ARO LIMA ERES TÚ. Es lo único que te localiza en las tres cajas sin leer.
      className={cn(
        '-ml-[6px] flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold text-white first:ml-0',
        miembro.isMe
          ? 'border-[color:var(--color-primary)] ring-1 ring-[color:var(--color-primary)]'
          : 'border-[color:var(--color-surface)]',
      )}
      style={{ backgroundColor: miembro.avatarColor }}
      title={`${miembro.displayName} · ${miembro.rank}º`}
    >
      {miembro.initials}
    </span>
  );
}

// ── B3 · La tabla completa ───────────────────────────────────────────────────

function Tabla({ liga }: { liga: League }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)]">
      <table className="w-full min-w-[280px] border-collapse text-left">
        <caption className="sr-only">
          Clasificación completa de la liga, {liga.size} personas
        </caption>
        <thead>
          <tr className="bg-[color:var(--color-surface-inset)]">
            <Th className="w-10">Puesto</Th>
            <Th>Quién</Th>
            <Th className="text-right">{liga.metric === 'days' ? 'Días' : 'Acumulado'}</Th>
          </tr>
        </thead>
        <tbody>
          {liga.standings.map((m) => (
            <tr
              key={m.id}
              className={cn(
                'border-t border-[color:var(--color-border-soft)]',
                m.isMe ? 'bg-[color:var(--color-primary-soft)]' : null,
              )}
            >
              <Td className="tabular-nums">{m.rank}º</Td>
              <Td>
                <span className="flex items-center gap-2">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: m.avatarColor }}
                    aria-hidden
                  >
                    {m.initials}
                  </span>
                  <span className={m.isMe ? 'font-semibold' : undefined}>
                    {m.displayName}
                    {m.isMe ? ' · tú' : ''}
                  </span>
                </span>
              </Td>
              <Td className="text-right tabular-nums">{cantidadDeLiga(m.value, liga.metric)}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={cn(
        'px-3 py-2 text-2xs font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={cn('px-3 py-2 text-xs text-[color:var(--color-text-strong)]', className)}>
      {children}
    </td>
  );
}
