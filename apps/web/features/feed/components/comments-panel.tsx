'use client';

// Panel de comentarios de una publicación — Figma S1 («Ver los 3 comentarios») y S12.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA Y NO OTRA
//
// De todo el muro que dibuja el Figma, ésta es la ÚNICA que funciona hoy de punta a
// punta contra el backend real, y por eso se construye primero:
//
//   GET  /api/v1/feed/{id}/comments  → FeedEndpoints.cs:70   (lee FeedComments)
//   POST /api/v1/feed/{id}/comment   → FeedEndpoints.cs:120  (ESCRIBE FeedComments)
//
// El resto del muro depende de que alguien escriba en `FeedItems`, y hoy no lo escribe
// nadie (`grep -rn "FeedItems.Add|new FeedItem(" backend/src` = 0 resultados). Los
// comentarios no: su tabla sí tiene productor, que es este propio panel.
//
// El contenedor ya dejaba los dos hooks preparados y lo decía por escrito en su
// cabecera: «el panel de comentarios —cuando Laurent lo diseñe— refetchee fresco».
// Esto es ese panel.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL ERROR NO TUMBA LA PUBLICACIÓN
//
// El Figma lo separa explícitamente en su cuarto estado vacío (5m): «No se pudo cargar
// lo social · Las reacciones y la clasificación no han cargado. **El resto de la
// actividad se ve con normalidad.**»
//
// Es una decisión de diseño buena y aquí se respeta al pie de la letra: si la lista de
// comentarios falla, se pinta una línea dentro del panel y la publicación entera sigue
// en pie, con sus métricas y su botón de ánimos. Un fallo de comentarios no es un fallo
// de la pantalla.

import { useId, useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { Button, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import type { FeedComment } from '../api/contracts/feed-interactions.contract';
import { useCommentFeedItemMutation, useFeedCommentsQuery } from '../api/queries';

const MAX = 2000; // el mismo tope que valida el contrato (FeedCommentRequestSchema)

interface CommentsPanelProps {
  itemId: string;
  /** Se avisa al contenedor para que refresque el contador de la publicación. */
  onComentarioCreado?: () => void;
}

export function CommentsPanel({ itemId, onComentarioCreado }: CommentsPanelProps) {
  const campoId = useId();
  const [texto, setTexto] = useState('');
  const [falloAlEnviar, setFalloAlEnviar] = useState(false);

  const comentarios = useFeedCommentsQuery(itemId);
  const crear = useCommentFeedItemMutation({
    onSuccess: () => {
      setTexto('');
      setFalloAlEnviar(false);
      comentarios.refetch();
      onComentarioCreado?.();
    },
    onError: () => setFalloAlEnviar(true),
  });

  const limpio = texto.trim();
  const puedeEnviar = limpio.length > 0 && limpio.length <= MAX && !crear.isPending;

  const enviar = () => {
    if (!puedeEnviar) return;
    crear.mutate({ itemId, body: { text: limpio } });
  };

  return (
    <section
      className="flex flex-col gap-3 border-t border-[color:var(--color-border-soft)] pt-3"
      data-component-id="CMP-FEED-Comentarios"
    >
      {comentarios.isPending ? (
        <Esqueleto />
      ) : comentarios.isError ? (
        // Una línea, dentro del panel. La publicación de arriba no se entera.
        <div className="flex items-center gap-2">
          <Icon name="alert-triangle" size={14} className="text-[color:var(--color-text-muted)]" />
          <Text as="p" size="xs" tone="muted">
            No se han podido cargar los comentarios. El resto de la publicación se ve con
            normalidad.
          </Text>
          <Button
            variant="link"
            size="sm"
            eventId="feed.item.comment"
            eventProps={{ itemId }}
            onClick={() => comentarios.refetch()}
          >
            <span className="text-xs font-semibold text-[color:var(--color-olive)]">
              Reintentar
            </span>
          </Button>
        </div>
      ) : comentarios.data && comentarios.data.comments.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {comentarios.data.comments.map((c) => (
            <li key={c.id}>
              <Comentario comentario={c} />
            </li>
          ))}
        </ul>
      ) : (
        <Text as="p" size="xs" tone="muted">
          Todavía no hay comentarios. Sé el primero en decir algo.
        </Text>
      )}

      {/* ── Redactar ─────────────────────────────────────────────────────── */}
      <div className="flex items-start gap-2">
        <label htmlFor={campoId} className="sr-only">
          Escribe un comentario
        </label>
        <input
          id={campoId}
          type="text"
          value={texto}
          maxLength={MAX}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            // Enter envía; Mayús+Enter no, para no tragarse un salto de línea futuro.
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              enviar();
            }
          }}
          placeholder="Escribe un comentario…"
          className="min-w-0 flex-1 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-sm text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-label)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
        />
        <Button
          eventId="feed.item.comment"
          eventProps={{ itemId }}
          variant="ghost"
          size="sm"
          loading={crear.isPending}
          disabled={!puedeEnviar}
          onClick={enviar}
          className="rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] font-semibold text-[color:var(--color-on-primary)] disabled:opacity-50"
        >
          Publicar
        </Button>
      </div>

      {falloAlEnviar ? (
        // Se dice que el texto NO se ha perdido, porque es lo primero que teme quien
        // acaba de escribir un párrafo y ve un error.
        <Text as="p" size="xs" className="text-[color:var(--color-danger-strong)]">
          No se ha podido publicar el comentario. Tu texto sigue aquí: vuelve a intentarlo.
        </Text>
      ) : null}
    </section>
  );
}

// ── Un comentario ────────────────────────────────────────────────────────────

function Comentario({ comentario }: { comentario: FeedComment }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]">
        {comentario.author.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={comentario.author.avatarUrl}
            alt=""
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <Icon name="profile" size={14} />
        )}
      </span>
      <div className="min-w-0 flex-1 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-3 py-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <Text as="span" size="xs" weight="bold" tone="strong">
            {comentario.author.name}
          </Text>
          <Text as="span" size="xs" tone="muted">
            {hace(comentario.createdAtUtc)}
          </Text>
        </div>
        <Text as="p" size="sm" className="leading-relaxed text-[color:var(--color-text-strong)]">
          {comentario.text}
        </Text>
      </div>
    </div>
  );
}

function Esqueleto() {
  return (
    <ul className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1].map((i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="size-7 shrink-0 animate-pulse rounded-full bg-[color:var(--color-surface-inset)]" />
          <span className="h-12 flex-1 animate-pulse rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)]" />
        </li>
      ))}
    </ul>
  );
}
