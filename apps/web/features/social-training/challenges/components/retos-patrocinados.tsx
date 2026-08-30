'use client';

// RETOS CON PREMIO DE MARCAS Y ORGANIZADORES — Figma S7, `19150:7955`.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA TARJETA, PIEZA A PIEZA
//
//   Cabecera (`19150:7957`) — cuadro blanco con las iniciales de la marca, su nombre, y
//     debajo «Patrocinado» o «Evento oficial». Va sobre un DEGRADADO que trae el propio
//     patrocinador: es su color, no uno del tema, y por eso viaja en el contrato.
//   Cuerpo (`19150:7963`) — título, qué se sortea, las caras de quien va, el recuento, y
//     dos botones: «Ver bases» y «Apuntarme» / «Ver premios».
//
// ─────────────────────────────────────────────────────────────────────────────
// LA TINTA SOBRE EL DEGRADADO NO SE DECIDE A OJO
//
// El degradado lo pone la marca y puede ser claro (naranja pálido) u oscuro (verde
// azulado). Se calcula la LUMINANCIA del extremo izquierdo —que es donde caen el cuadro y
// el nombre— y se elige tinta blanca o tinta oscura según el contraste real. Escribir
// siempre en blanco es lo que produce el nombre de una marca ilegible sobre su propio
// color corporativo.
//
// «VER BASES» Y «VER PREMIOS» DESPLIEGAN. Las condiciones de un sorteo se leen sin salir de
// la aplicación y sin depender de que una marca mantenga una URL viva.

import { Icon } from '@/components/ui/icon';
import { Button, Text } from '@/shared/ui';
import { useState } from 'react';
import type { SponsoredChallenge } from '../api/contracts/sponsored.contract';
import { miles } from '../lib/liga';
import { tintaSobre } from '../lib/tinta';

export interface RetosPatrocinadosProps {
  items: SponsoredChallenge[];
  /** id del reto con una acción en curso, o `null`. */
  pendienteId: string | null;
  onApuntarse: (item: SponsoredChallenge) => void;
}

export function RetosPatrocinados({ items, pendienteId, onApuntarse }: RetosPatrocinadosProps) {
  return (
    <div
      className="grid grid-cols-1 gap-3 lg:grid-cols-2"
      data-component-id="CMP-S7-Patrocinados"
      data-figma-frame="19150:7955"
    >
      {items.map((item) => (
        <TarjetaPatrocinada
          key={item.id}
          item={item}
          ocupado={pendienteId === item.id}
          onApuntarse={onApuntarse}
        />
      ))}
    </div>
  );
}

function TarjetaPatrocinada({
  item,
  ocupado,
  onApuntarse,
}: {
  item: SponsoredChallenge;
  ocupado: boolean;
  onApuntarse: (item: SponsoredChallenge) => void;
}) {
  const [abierto, setAbierto] = useState<'bases' | 'premios' | null>(null);
  const tinta = tintaSobre(item.sponsor.gradientFrom);

  return (
    <article className="flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] shadow-sm">
      {/* CABECERA CON EL COLOR DE LA MARCA (`19150:7957`) */}
      <div
        className="flex items-center gap-3 px-3.5 py-3"
        style={{
          backgroundImage: `linear-gradient(174deg, ${item.sponsor.gradientFrom}, ${item.sponsor.gradientTo})`,
        }}
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface)] text-xs font-bold text-[color:var(--color-text-strong)]"
          aria-hidden
        >
          {item.sponsor.initials}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-bold" style={{ color: tinta.fuerte }}>
            {item.sponsor.name}
          </span>
          <span
            className="text-2xs font-semibold uppercase tracking-[0.04em]"
            style={{ color: tinta.suave }}
          >
            {item.sponsor.kind === 'event' ? 'Evento oficial' : 'Patrocinado'}
          </span>
        </div>
      </div>

      {/* CUERPO (`19150:7963`) */}
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <Text as="h3" size="base" weight="bold" tone="strong" family="display">
          {item.title}
        </Text>
        <Text as="p" size="xs" tone="muted">
          {item.prizeText}
        </Text>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center">
            {item.participants.map((p) => (
              <span
                key={p.id}
                className="-ml-[6px] flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] text-[8px] font-bold text-white first:ml-0"
                style={{ backgroundColor: p.avatarColor }}
                aria-hidden
              >
                {p.initials}
              </span>
            ))}
            {item.overflowCount > 0 ? (
              <span
                className="-ml-[6px] flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-text-faint)] text-[8px] font-bold text-white"
                aria-hidden
              >
                +{item.overflowCount}
              </span>
            ) : null}
          </div>
          <Text as="span" size="xs" tone="muted">
            {miles(item.participantCount)} apuntados
          </Text>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setAbierto((v) => (v === 'bases' ? null : 'bases'))}
            aria-expanded={abierto === 'bases'}
            data-event-id="social.community.scope"
            className="inline-flex h-[25px] items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            Ver bases
            <Icon name={abierto === 'bases' ? 'chevron-up' : 'chevron-down'} size={11} />
          </button>

          {item.prizes.length > 0 ? (
            <button
              type="button"
              onClick={() => setAbierto((v) => (v === 'premios' ? null : 'premios'))}
              aria-expanded={abierto === 'premios'}
              data-event-id="social.community.scope"
              className="inline-flex h-[25px] items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              Ver premios
              <Icon name={abierto === 'premios' ? 'chevron-up' : 'chevron-down'} size={11} />
            </button>
          ) : null}

          {item.joined ? (
            // FONDO LIMA ⇒ TINTA `--color-on-primary`. Nunca la del tema.
            <span className="inline-flex h-[25px] items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 text-2xs font-bold text-[color:var(--color-on-primary)]">
              <Icon name="check" size={12} />
              Ya estás dentro
            </span>
          ) : (
            <Button
              eventId="social.challenge.join"
              size="sm"
              loading={ocupado}
              onClick={() => onApuntarse(item)}
              className="h-[25px] px-3 text-2xs normal-case"
            >
              Apuntarme
            </Button>
          )}
        </div>

        {abierto ? (
          <ul className="flex list-disc flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] p-3 pl-6">
            {(abierto === 'bases' ? item.rules : item.prizes).map((linea) => (
              <li key={linea} className="text-2xs text-[color:var(--color-text-muted)]">
                {linea}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
