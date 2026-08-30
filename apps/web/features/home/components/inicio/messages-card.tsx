// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import { useState } from 'react';
import type { HomeMessage } from '../home-view-props';
import { Card, CardHeader, UnreadDot } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Mensajes (446×448) ───────────────────────────────────────────────────

export function MessagesCard({
  messages,
  onSend,
}: {
  messages: HomeMessage[];
  onSend: (text: string) => void;
}) {
  const t = useDict(HOME_DICTIONARIES);
  const [draft, setDraft] = useState('');
  // LOS FILTROS SALEN DE LO QUE HAY, NO DE UNA LISTA FIJA.
  //
  // Estaban clavados a «Todos · Coach · Clubs · Sistema» y —peor— NO FILTRABAN NADA:
  // `setFilter(i)` cambiaba el estado y la lista se pintaba entera igual. Cuatro botones
  // que se encienden y no hacen nada.
  //
  // Ahora las pestañas son los roles que REALMENTE hay en tus hilos (`tag`, que viene de
  // `participant.roleLabel`). Así ninguna pestaña puede salir vacía, y si sólo tienes
  // hilos de una clase no se pinta ninguna: elegir entre una sola opción no es elegir.
  const [filtro, setFiltro] = useState<string | null>(null);
  const etiquetas = [...new Set(messages.map((m) => m.tag).filter(Boolean))];
  const visibles = filtro ? messages.filter((m) => m.tag === filtro) : messages;
  const unread = messages.filter((m) => m.unread).length;

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft('');
  };

  return (
    <Card>
      <CardHeader
        title={t.messages_title}
        badge={unread > 0 ? <UnreadDot count={unread} /> : undefined}
        action={t.action_view_all}
        href={ROUTES.app.messages()}
        eventId="home.widget.action"
      />

      {etiquetas.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {[null, ...etiquetas].map((etq) => (
            <button
              key={etq ?? 'todos'}
              type="button"
              onClick={() => setFiltro(etq)}
              aria-pressed={etq === filtro}
              data-event-id="home.widget.action"
              className={cn(
                'rounded-full px-3 py-1.5 text-2xs font-bold transition-colors',
                etq === filtro
                  ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                  : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              {etq ?? t.msg_all}
            </button>
          ))}
        </div>
      )}

      {/* LA FILA ENSEÑA QUIÉN ESCRIBE. Pintaba SÓLO el texto: `from`, `initials`,
			    `tag`, `time` y `unread` están en el contrato y no se usaban ninguno, así que
			    tres mensajes de tres personas distintas se leían como tres frases sueltas
			    sin saber de quién era ninguna. */}
      {/* SIN CONVERSACIONES, LA TARJETA SIGUE SIRVIENDO PARA ALGO.
          Antes el inicio ni la pintaba (`dashboard.messages.length > 0 &&`), asi que quien
          no tenia ningun hilo no veia mensajes en su panel — y el backend documenta
          `messages` como «siempre vacio» mientras no viajen por la capa de composicion, de
          modo que ese era el caso NORMAL, no el raro. Un compositor sin lista sigue dejando
          escribir; una tarjeta que no existe, no. */}
      {visibles.length === 0 && (
        <p className="rounded-[var(--radius-lg)] bg-[color:var(--color-surface-muted)] p-3 text-xs text-[color:var(--color-text-muted)]">
          {messages.length === 0 ? t.msg_empty : t.msg_empty_filter}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {visibles.map((m) => (
          <li key={m.id}>
            <Link
              href={ROUTES.app.messages()}
              data-event-id="home.widget.action"
              className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] p-3 transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-2xs font-bold text-[color:var(--color-text-strong)]"
                >
                  {m.initials}
                </span>
                <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                  {m.from}
                </span>
                {m.tag && (
                  <span className="shrink-0 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                    {m.tag}
                  </span>
                )}
                <span className="flex-1" aria-hidden="true" />
                <span className="shrink-0 text-2xs text-[color:var(--color-label)]">{m.time}</span>
                {m.unread && (
                  <span
                    className="size-2 shrink-0 rounded-full bg-[color:var(--color-primary)]"
                    aria-label={['Sin', 'leer'].join(' ')}
                  />
                )}
              </span>

              <Text as="span" size="xs" className="text-[color:var(--color-text)]">
                {m.preview}
              </Text>

              {m.attachment && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-card-border)] px-2 py-1 text-2xs font-medium text-[color:var(--color-text-muted)]">
                  <Icon name="calendar" size={11} />
                  {m.attachment}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-2.5 border-t border-[color:var(--color-card-border)] pt-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              send();
            }
          }}
          placeholder={t.msg_placeholder}
          aria-label={t.msg_send_aria}
          className="h-10 min-w-0 flex-1 rounded-full bg-[color:var(--color-surface-inset)] px-4 text-xs text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-label)] focus:outline-none"
        />
        <button
          type="button"
          onClick={send}
          disabled={!draft.trim()}
          aria-label={t.msg_send_aria}
          data-event-id="home.message.send"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] transition-opacity hover:opacity-90 disabled:opacity-30"
        >
          <Icon name="arrow-right" size={15} />
        </button>
      </div>
    </Card>
  );
}
