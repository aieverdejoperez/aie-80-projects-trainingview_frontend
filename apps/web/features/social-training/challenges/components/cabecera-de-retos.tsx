'use client';

// LA CABECERA DE «RETOS Y LIGAS» — Figma S7, `19150:7770`.
//
// Título, la frase de principios, y las DOS acciones del nodo: «Cómo funcionan»
// (`19150:7775`) y «Crear un reto» (`19150:7777`).
//
// ─────────────────────────────────────────────────────────────────────────────
// «CÓMO FUNCIONAN» DESPLIEGA AQUÍ, NO LLEVA A UNA AYUDA
//
// Es una pregunta que se hace mirando la pantalla: cuánto dura una jornada, qué cuenta,
// qué pasa si sales. Mandar a otra página a leerlo obliga a volver para comprobar lo que
// acabas de leer contra lo que estás viendo. Además, una página de ayuda es una ruta que
// hoy no existe y que habría que inventarse.
//
// El texto NO promete nada que la liga no haga: cada línea se corresponde con un campo del
// contrato (`matchday`, `recalcWeekday`, `tiers[].slots`, `canLeave`).

import { Icon } from '@/components/ui/icon';
import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { Button, Text } from '@/shared/ui';
import { useState } from 'react';

export interface CabeceraDeRetosProps {
  onCrear: () => void;
}

export function CabeceraDeRetos({ onCrear }: CabeceraDeRetosProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  const [abierto, setAbierto] = useState(false);

  return (
    <header className="flex flex-col gap-3" data-figma-frame="19150:7770">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <Text
            as="h1"
            size="3xl"
            weight="bold"
            tone="strong"
            family="display"
            className="tracking-tight"
          >
            {t.retos_titulo}
          </Text>
          {/* Literal del Figma. Es una declaración de principios y no se reescribe:
					    dice que competir no te toca el entrenamiento. */}
          <Text as="p" size="sm" tone="muted" className="max-w-[70ch]">
            {t.retos_intro}
          </Text>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            data-event-id="social.community.scope"
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-4 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            {t.retos_como_funcionan}
            <Icon name={abierto ? 'chevron-up' : 'chevron-down'} size={12} />
          </button>
          <Button
            eventId="social.challenges.join"
            size="sm"
            onClick={onCrear}
            className="h-8 px-4 normal-case"
          >
            {t.retos_crear}
          </Button>
        </div>
      </div>

      {abierto ? (
        <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          {EXPLICACION.map((linea) => (
            <div key={linea.titulo} className="flex gap-2.5">
              <span
                className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-olive)]"
                aria-hidden
              >
                <Icon name={linea.icono} size={13} />
              </span>
              <div className="flex min-w-0 flex-col">
                <Text as="p" size="xs" weight="semibold" tone="strong">
                  {linea.titulo}
                </Text>
                <Text as="p" size="xs" tone="muted">
                  {linea.detalle}
                </Text>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </header>
  );
}

/** Cada línea se corresponde con un campo del contrato de la liga. Nada prometido de más. */
const EXPLICACION = [
  {
    icono: 'trophy' as const,
    titulo: 'Una liga son personas de tu nivel, no de tu ciudad',
    detalle:
      'Se agrupa por división y grupo. Suben los primeros, bajan los últimos y el resto se queda: cuántos, lo dice cada tramo con sus plazas.',
  },
  {
    icono: 'calendar' as const,
    titulo: 'Se recalcula una vez por semana',
    detalle:
      'No en directo. Entre recálculo y recálculo la tabla no se mueve, así que una salida de hoy puede tardar en aparecer.',
  },
  {
    icono: 'privacy' as const,
    titulo: 'Solo cuenta lo que publicas',
    detalle:
      'Una salida guardada en privado no suma en la liga. Es la única forma de que nadie tenga que enseñar lo que no quiere para competir.',
  },
  {
    icono: 'logout' as const,
    titulo: 'Salir no te toca el entrenamiento',
    detalle:
      'Puedes salir cuando quieras. Tu plan, tus sesiones y tu historial se quedan exactamente igual.',
  },
];
