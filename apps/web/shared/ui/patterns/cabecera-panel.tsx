'use client';

// Cabecera de un panel de pantalla partida.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA QUE RESUELVE, MEDIDO EN PANTALLA
//
// `/my-team` pone dos listas de personas una al lado de la otra, y son CONCEPTOS
// OPUESTOS: a la izquierda la gente a la que entrenas tú, a la derecha la gente que te
// entrena a ti. Hoy se ven idénticas —mismo blanco, mismo título, misma tipografía, sin
// icono y sin separación— así que se leen como una sola lista larga partida por la mitad.
//
// La propia vista de coaches lo confiesa en un comentario: «la misma persona ve dos listas
// de personas y hasta ahora nada explicaba que una es "los que me ven a mí" y la otra "los
// que veo yo" — el único sitio donde estaba escrito era un comentario de código».
//
// Esta cabecera es donde eso se dice EN PANTALLA.
//
// ─────────────────────────────────────────────────────────────────────────────
// LAS REGLAS DEL DISEÑO
//
// 1. UN ICONO EN TESELA, DISTINTO POR LADO. Es lo que se ve antes de leer nada y lo que
//    permite volver a orientarse al hacer scroll. `team` y `coach` existen los dos en
//    `ICON_MAP`: no hay que inventar ninguno.
//
// 2. LA DIRECCIÓN DE LA RELACIÓN, EN UNA FRASE. «A quién entrenas tú» / «Quién te entrena
//    a ti». Es el dato que distingue los dos lados y no estaba escrito en ningún sitio
//    visible.
//
// 3. LOS RECUENTOS COMO CIFRAS, NO COMO UNA FRASE GRIS. «2 atletas · 3 en el cuerpo
//    técnico · 2 invitaciones» era una línea de 11 px que nadie lee. Como tres cifras con
//    su rótulo se leen de un vistazo, que es para lo que están.
//
// 4. UN SOLO ACENTO DE COLOR POR LADO, y en la tesela — no en el fondo del panel. Teñir
//    media pantalla de lima haría ilegible todo lo que lleva encima; teñir una tesela de
//    44 px la identifica sin coste.
//
// 5. TINTA NEGRA SOBRE LIMA, SIEMPRE (`--color-on-primary`). Los `-soft` son invariantes
//    en los 19 temas mientras que `--color-text-strong` se vuelve blanco en los cuatro
//    oscuros: escribir con la tinta del tema sobre lima pálido da texto invisible.

import type { ReactNode } from 'react';

import { Icon, type IconName } from '@/components/ui/icon';
import { cn } from '@/shared/utils/cn';
import { Text } from '../primitives/text';

/** Cifra con su rótulo. Se omite el bloque entero si no hay ninguna. */
export interface CifraPanel {
  valor: number;
  /** Rótulo en singular. */
  rotulo: string;
  /** Rótulo en plural. Si falta, se usa el singular tal cual. */
  rotuloPlural?: string;
}

export interface CabeceraPanelProps {
  icono: IconName;
  titulo: string;
  /** La dirección de la relación, en una frase. Es lo que distingue este lado del otro. */
  direccion: string;
  cifras?: readonly CifraPanel[];
  /** Acción principal del panel (invitar, normalmente). */
  accion?: ReactNode;
  /**
   * `primario` tiñe la tesela de lima; `neutro` la deja en gris de superficie. Un panel
   * de cada tono por pantalla: si los dos son lima, vuelven a ser el mismo lado.
   */
  tono?: 'primario' | 'neutro';
  className?: string;
}

export function CabeceraPanel({
  icono,
  titulo,
  direccion,
  cifras,
  accion,
  tono = 'primario',
  className,
}: CabeceraPanelProps) {
  const tesela =
    tono === 'primario'
      ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
      : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]';

  const conCifras = (cifras ?? []).filter((c) => c.valor > 0);

  return (
    <header
      className={cn('flex flex-col gap-4 pb-4', className)}
      data-component-id="CMP-UI-CabeceraPanel"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)]',
              tesela,
            )}
            aria-hidden="true"
          >
            <Icon name={icono} size={22} />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <Text
              as="h2"
              family="display"
              size="2xl"
              weight="bold"
              tone="strong"
              className="tracking-tight"
            >
              {titulo}
            </Text>
            <Text as="p" size="sm" tone="muted">
              {direccion}
            </Text>
          </div>
        </div>
        {accion}
      </div>

      {conCifras.length > 0 ? (
        <dl className="flex flex-wrap gap-x-7 gap-y-2 border-t border-[color:var(--color-border-soft)] pt-3">
          {conCifras.map((c) => (
            <div key={c.rotulo} className="flex items-baseline gap-1.5">
              <dt className="sr-only">{c.valor === 1 ? c.rotulo : (c.rotuloPlural ?? c.rotulo)}</dt>
              <dd className="font-display text-lg font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
                {c.valor}
              </dd>
              <span className="text-xs text-[color:var(--color-text-muted)]">
                {c.valor === 1 ? c.rotulo : (c.rotuloPlural ?? c.rotulo)}
              </span>
            </div>
          ))}
        </dl>
      ) : null}
    </header>
  );
}
