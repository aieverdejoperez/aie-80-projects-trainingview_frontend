'use client';

// BUSCADOR DE PERSONAS del campo "Correo o usuario" del diálogo de invitar.
//
// El problema que resuelve, en las palabras de Laurent: «al poner el nombre deberían ir
// apareciendo los usuarios disponibles, con su foto así en círculo y su nombre, por si
// los buscamos por nombre». Antes esto era un campo de texto pelado, sin sugerencias:
// para invitar a alguien había que saberse su correo de memoria.
//
// LAS DECISIONES QUE NO SON DE MAQUETACIÓN
//
// 1. EL TEXTO LIBRE SIGUE VALIENDO, y ése es el punto entero. Invitar a alguien que NO
//    está en TrainingView es el caso principal —es cómo entra gente nueva al producto—,
//    así que esto NO es un selector: es un campo de texto que además sugiere. Se puede
//    escribir un correo que no encuentra a nadie y enviar igual. La interfaz lo dice
//    explícitamente (`free_email_hint`) para que se vea cuál de las dos cosas pasa.
//
// 2. QUIEN YA ES TUYO SALE, PERO NO SE PUEDE ELEGIR. Ocultar a quien ya entrena contigo
//    haría que el entrenador buscara "Ana", no la encontrara y concluyera que no está.
//    Sale, con su etiqueta ("Ya entrena contigo", "Invitación pendiente") y sin poder
//    seleccionarse: la lista informa en vez de mentir por omisión.
//
// 3. LAS FLECHAS SE SALTAN LO NO SELECCIONABLE. Si ArrowDown parase sobre "Ana Serrano ·
//    Ya entrena contigo", Enter no haría nada y parecería que el teclado está roto.
//    Llevan `aria-disabled` para quien recorra la lista con el lector de pantalla, pero
//    la navegación por flechas sólo se detiene donde Enter tiene efecto.
//
// 4. SEMÁNTICA ARIA DE COMBOBOX (patrón APG "combobox con listbox"): el input lleva
//    `role="combobox"`, `aria-expanded`, `aria-controls` y `aria-activedescendant`; el
//    desplegable es un `role="listbox"` con `role="option"`. El foco NUNCA sale del
//    input —se mueve el `aria-activedescendant`, no el foco real—, que es lo que permite
//    seguir escribiendo mientras se navega. Un buscador que sólo va con ratón está a
//    medias.
//
// 5. LA ANSIEDAD DE RED SE CORTA EN TRES SITIOS: retardo (`useDebounce`, 220 ms), mínimo
//    de caracteres (`isSearchableQuery`) y —lo importante— el término va en la clave de
//    caché de react-query, así que la respuesta de "luc" no puede pisar a la de "lucia"
//    aunque llegue después. Detalle en `api/queries/use-invite-candidates.ts`.
//
// Este archivo NO es una `*-view.tsx`: es un componente de la feature que sí puede
// llamar a su propia capa `api/` (B8 sólo aplica a las views), igual que hace el diálogo
// que lo contiene.

import type { AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { cn } from '@/lib/utils/cn';
import { useDebounce } from '@/shared/utils/use-debounce';
import { Check, Loader2, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { InviteCandidate } from '../api/contracts/athlete-invite-candidates.contract';
import { isSearchableQuery, useInviteCandidatesQuery } from '../api/queries';
import { PersonAvatar } from './athlete-avatar';

type InviteDict = AthletesDict['invite'];

/** Retardo antes de preguntar. 220 ms: por debajo se dispara entre letra y letra de una
 *  mecanógrafa rápida; por encima se nota el retraso al parar de escribir. */
const DEBOUNCE_MS = 220;

export interface AthleteInviteSearchProps {
  t: InviteDict;
  /** Texto del campo. Lo posee el diálogo: es lo que se manda al enviar. */
  value: string;
  onChange: (value: string) => void;
  /** Persona elegida de la lista, o `null` si lo escrito es texto libre. */
  picked: InviteCandidate | null;
  onPick: (candidate: InviteCandidate | null) => void;
  /** Enter con el desplegable cerrado = enviar el formulario. */
  onSubmit: () => void;
  invalid: boolean;
  /**
   * Buzón donde este componente deja su manejador de Escape. Quien manda sobre Escape es
   * Radix (`onEscapeKeyDown` del `Dialog.Content`), así que el diálogo pregunta aquí
   * primero: si el desplegable estaba abierto, el handler devuelve `true` y el diálogo
   * NO se cierra. Interceptarlo desde dentro con `stopPropagation` dependería de dónde
   * ponga Radix su listener y se rompería en la próxima versión.
   */
  escapeHandlerRef?: React.MutableRefObject<(() => boolean) | null>;
}

/** Qué se manda al servidor cuando eliges a alguien: el handle si lo tiene, si no el correo. */
function identifierOf(candidate: InviteCandidate): string {
  if (candidate.handle) return `@${candidate.handle}`;
  return candidate.email ?? candidate.name;
}

/** ¿Lo escrito es un correo completo? Decide el aviso de "le llega por correo". */
function pareceCorreoCompleto(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function AthleteInviteSearch({
  t,
  value,
  onChange,
  picked,
  onPick,
  onSubmit,
  invalid,
  escapeHandlerRef,
}: AthleteInviteSearchProps) {
  const listboxId = useId();
  const optionId = (index: number) => `${listboxId}-opt-${index}`;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const term = useDebounce(value, DEBOUNCE_MS);
  // Elegido a alguien, deja de buscarse: el campo pasa a contener su handle y volver a
  // preguntar por él sólo sirve para que el desplegable reaparezca encima de lo elegido.
  const query = useInviteCandidatesQuery(term, open && !picked);

  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const seleccionables = useMemo(
    () =>
      items.map((item, index) => ({ item, index })).filter((o) => o.item.relation === 'invitable'),
    [items],
  );

  // El índice activo se reinicia cuando cambia la lista: mantener el 3 sobre una lista
  // que ahora tiene un elemento deja el `aria-activedescendant` apuntando al vacío.
  useEffect(() => {
    setActiveIndex(-1);
  }, [items]);

  // Escape con el desplegable abierto lo cierra y NO cierra el diálogo (ver la prop).
  useEffect(() => {
    if (!escapeHandlerRef) return;
    escapeHandlerRef.current = () => {
      if (!open) return false;
      setOpen(false);
      setActiveIndex(-1);
      return true;
    };
    return () => {
      escapeHandlerRef.current = null;
    };
  }, [escapeHandlerRef, open]);

  const buscando = query.isFetching;
  const hayTermino = isSearchableQuery(term);
  const mostrarPanel = open && !picked && hayTermino;

  const elegir = (candidate: InviteCandidate) => {
    if (candidate.relation !== 'invitable') return;
    onChange(identifierOf(candidate));
    onPick(candidate);
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const mover = (delta: number) => {
    if (seleccionables.length === 0) return;
    setOpen(true);
    const posActual = seleccionables.findIndex((o) => o.index === activeIndex);
    // -1 (nada activo) + delta 1 → 0, el primero. Con delta -1 → el último, que es lo que
    // se espera al pulsar flecha arriba desde el campo.
    const siguiente =
      posActual === -1
        ? delta > 0
          ? 0
          : seleccionables.length - 1
        : (posActual + delta + seleccionables.length) % seleccionables.length;
    setActiveIndex(seleccionables[siguiente]?.index ?? -1);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      mover(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      mover(-1);
      return;
    }
    if (event.key === 'Enter') {
      const activo = activeIndex >= 0 ? items[activeIndex] : undefined;
      if (mostrarPanel && activo) {
        // Enter sobre una sugerencia la elige y NO envía: enviar de golpe le quitaría al
        // entrenador la oportunidad de rellenar el destino o el mensaje.
        event.preventDefault();
        elegir(activo);
        return;
      }
      onSubmit();
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {t.identifier_label}
      </span>

      <div className="relative">
        <Search
          size={15}
          strokeWidth={2.2}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--color-label)]"
        />
        <input
          ref={inputRef}
          // El primer campo de un diálogo que se abre justo para escribir aquí.
          autoFocus
          value={value}
          role="combobox"
          aria-expanded={mostrarPanel}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            mostrarPanel && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          aria-describedby={`${listboxId}-hint`}
          autoComplete="off"
          onChange={(e) => {
            onChange(e.target.value);
            // Escribir después de haber elegido deshace la elección: si no, el campo diría
            // "Invitarás a Lucía Pons" mientras el texto ya pone otra cosa.
            if (picked) onPick(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          placeholder={t.identifier_placeholder}
          aria-label={t.identifier_label}
          aria-invalid={invalid}
          className="w-full rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-2.5 pl-9 pr-9 text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
        />
        {buscando && mostrarPanel && (
          <Loader2
            size={15}
            aria-hidden="true"
            className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[color:var(--color-label)]"
          />
        )}

        {mostrarPanel && (
          <Panel
            t={t}
            listboxId={listboxId}
            optionId={optionId}
            items={items}
            activeIndex={activeIndex}
            onHover={setActiveIndex}
            onPick={elegir}
            isLoading={buscando && items.length === 0}
            isError={query.isError}
            hasMore={query.data?.hasMore ?? false}
          />
        )}
      </div>

      {/* Región viva: el lector de pantalla tiene que enterarse de cuántos resultados hay
          sin que el foco se mueva de sitio. Sin esto el combobox es mudo para quien no ve
          el desplegable. */}
      <span aria-live="polite" className="sr-only">
        {mostrarPanel && !buscando
          ? items.length === 0
            ? t.search_empty_title
            : `${items.length} · ${t.search_results_label}`
          : ''}
      </span>

      <Pie
        t={t}
        id={`${listboxId}-hint`}
        picked={picked}
        onClear={() => {
          onPick(null);
          onChange('');
          inputRef.current?.focus();
        }}
        correoLibre={!picked && pareceCorreoCompleto(value)}
      />
    </div>
  );
}

/** El desplegable. Tres estados vacíos distintos, porque tienen tres salidas distintas. */
function Panel({
  t,
  listboxId,
  optionId,
  items,
  activeIndex,
  onHover,
  onPick,
  isLoading,
  isError,
  hasMore,
}: {
  t: InviteDict;
  listboxId: string;
  optionId: (index: number) => string;
  items: InviteCandidate[];
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (candidate: InviteCandidate) => void;
  isLoading: boolean;
  isError: boolean;
  hasMore: boolean;
}) {
  return (
    <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-10 overflow-hidden rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
      {/* El listbox existe SIEMPRE aunque esté vacío: `aria-controls` del combobox apunta
          a este id y un id que aparece y desaparece deja el atributo colgando. */}
      <ul
        id={listboxId}
        // `role="listbox"` explícito: es lo que exige el patrón combobox de APG y lo que
        // busca `aria-controls` del input.
        role="listbox"
        aria-label={t.search_results_label}
        className="max-h-[264px] overflow-y-auto"
      >
        {items.map((candidate, index) => {
          const seleccionable = candidate.relation === 'invitable';
          const activo = index === activeIndex;
          return (
            <li
              key={candidate.id}
              id={optionId(index)}
              role="option"
              aria-selected={activo}
              aria-disabled={!seleccionable}
              data-event-id={seleccionable ? 'athletes.invite.pick_suggestion' : undefined}
              data-testid="invite-suggestion"
              data-relation={candidate.relation}
              // El foco no se mueve nunca del input (patrón combobox): la fila se "activa"
              // con `aria-activedescendant`, así que el ratón sólo marca el activo.
              onMouseEnter={() => seleccionable && onHover(index)}
              // Sin esto, el mousedown quita el foco al input, el `onBlur` cierra el panel
              // y el click nunca llega a la fila. Es el fallo clásico del desplegable
              // "que no se puede clicar".
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => seleccionable && onPick(candidate)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5',
                seleccionable ? 'cursor-pointer' : 'cursor-default opacity-70',
                activo && 'bg-[color:var(--color-surface-inset)]',
              )}
            >
              <PersonAvatar
                name={candidate.name}
                initials={candidate.initials}
                avatarUrl={candidate.avatarUrl}
                size={34}
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                  {candidate.name}
                </span>
                {/* Segunda línea: lo que hizo que salga. Si acertaste por correo se enseña
                    el correo; si no, el handle. Enseñar el correo de alguien a quien has
                    encontrado por su nombre sería filtrarlo (ver contrato, privacidad §2). */}
                <span className="truncate text-2xs text-[color:var(--color-text-muted)]">
                  {candidate.matchedOn === 'email' && candidate.email
                    ? candidate.email
                    : candidate.handle
                      ? `@${candidate.handle}`
                      : (candidate.contextLabel ?? '')}
                </span>
              </span>
              <Relacion t={t} relation={candidate.relation} contextLabel={candidate.contextLabel} />
            </li>
          );
        })}
      </ul>

      {isLoading && <Aviso texto={t.search_loading} />}
      {!isLoading && isError && <Aviso texto={t.search_error} tono="danger" />}
      {!isLoading && !isError && items.length === 0 && (
        <div className="px-3 py-3">
          <p className="text-xs font-bold text-[color:var(--color-text-strong)]">
            {t.search_empty_title}
          </p>
          <p className="mt-0.5 text-2xs text-[color:var(--color-text-muted)]">
            {t.search_empty_body}
          </p>
        </div>
      )}
      {hasMore && items.length > 0 && (
        <p className="border-t border-[color:var(--color-border)] px-3 py-2 text-2xs text-[color:var(--color-text-muted)]">
          {t.search_more}
        </p>
      )}
    </div>
  );
}

function Aviso({ texto, tono = 'muted' }: { texto: string; tono?: 'muted' | 'danger' }) {
  return (
    <p
      className={cn(
        'px-3 py-3 text-xs',
        tono === 'danger'
          ? 'text-[color:var(--color-danger)]'
          : 'text-[color:var(--color-text-muted)]',
      )}
    >
      {texto}
    </p>
  );
}

/**
 * Etiqueta derecha de la fila. Para quien SÍ se puede invitar enseña el contexto que
 * desambigua ("Club Running Madrid", "3 conocidos en común"); para quien no, el motivo.
 * Es el mismo hueco porque es la misma pregunta: "¿quién es este y qué hago con él?".
 */
function Relacion({
  t,
  relation,
  contextLabel,
}: {
  t: InviteDict;
  relation: InviteCandidate['relation'];
  contextLabel: string | null;
}) {
  if (relation === 'invitable') {
    if (!contextLabel) return null;
    return (
      <span className="ml-auto hidden shrink-0 max-w-[40%] truncate text-3xs text-[color:var(--color-label)] sm:block">
        {contextLabel}
      </span>
    );
  }
  const texto =
    relation === 'already_athlete'
      ? t.search_already_athlete
      : relation === 'already_invited'
        ? t.search_already_invited
        : t.search_self;
  return (
    <span className="ml-auto shrink-0 rounded-full bg-[color:var(--color-surface-inset)] px-2 py-1 text-3xs font-bold text-[color:var(--color-text-muted)]">
      {texto}
    </span>
  );
}

/**
 * Línea de debajo del campo. Es la que hace visible CUÁL DE LAS DOS COSAS está pasando:
 * has elegido a una persona del directorio, o vas a mandar un correo a alguien de fuera.
 * Sin esto las dos se ven igual —texto en una caja— y el entrenador no sabe si el
 * buscador le ha entendido.
 */
function Pie({
  t,
  id,
  picked,
  onClear,
  correoLibre,
}: {
  t: InviteDict;
  id: string;
  picked: InviteCandidate | null;
  onClear: () => void;
  correoLibre: boolean;
}) {
  if (picked) {
    return (
      <span
        id={id}
        data-testid="invite-picked"
        className="flex items-center gap-2 rounded-[10px] bg-[color:var(--color-surface-inset)] px-2 py-1.5"
      >
        <Check size={13} strokeWidth={2.6} className="text-[color:var(--color-text-strong)]" />
        <span className="min-w-0 flex-1 truncate text-2xs text-[color:var(--color-text-muted)]">
          {t.picked_label}{' '}
          <strong className="font-bold text-[color:var(--color-text-strong)]">{picked.name}</strong>
        </span>
        <button
          type="button"
          onClick={onClear}
          data-event-id="athletes.invite.clear_suggestion"
          aria-label={t.picked_clear}
          className="flex size-5 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
        >
          <X size={12} strokeWidth={2.4} />
        </button>
      </span>
    );
  }

  return (
    <span id={id} className="text-2xs text-[color:var(--color-text-muted)]">
      {correoLibre ? t.free_email_hint : t.search_hint}
    </span>
  );
}
