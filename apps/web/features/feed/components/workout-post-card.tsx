'use client';

// Tarjeta de una publicación del muro — Figma S1 (`19135:7401`).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE PINTA Y QUÉ NO, Y POR QUÉ
//
// El Figma dibuja CUATRO tipos de publicación: actividad, logro, reto del club y ruta
// guardada. El contrato sólo tiene tres valores de `kind` (`activity` | `achievement` |
// `post`, feed.contract.ts:44), así que aquí hay tres. El reto del club y la ruta
// guardada NO se pintan como publicación: no hay campo del que sacarlos. Los dos tienen
// endpoint propio (`social-training/challenges` y `/routes`) y su sitio es la barra
// derecha, donde ya viven.
//
// Faltan a propósito, y cada una por su motivo medido:
//   · DESNIVEL — el resumen trae `sport`, `distanceM`, `durationMin` y `date`. No hay
//     desnivel. Se pintan DOS métricas, no tres.
//   · La barra de reparto de zonas («34 % en Z3») — no hay zonas en el contrato.
//   · La rejilla de fotos — no hay fotos en el contrato.
//   · Los distintivos «1 PR» y «Te sigue» — no hay ni récords ni relación en el contrato.
//   · Las caras apiladas de quien ha dado ánimos — el backend TIENE
//     `GET /posts/{id}/reactions`, pero el frontend no lo consume y MSW no lo sirve; se
//     pinta el recuento, que sí es un dato que ya llega.
//   · «Guardar» — no hay endpoint para guardar una publicación (sí para guardar RUTAS,
//     que es otra cosa). Un botón que no guarda nada es peor que no tenerlo.
//   · El menú «···» — no hay ninguna acción que ofrecer todavía.
//
// Lo que SÍ está entero: autor con su color, disciplina con su baldosa, título, las dos
// métricas reales, los contadores, y TRES acciones que funcionan de verdad — dar ánimos
// (`POST feed/:id/like`), comentar (`POST feed/:id/comment`) y compartir, que no necesita
// servidor ninguno porque es el propio navegador.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA REGLA DEL VERDE
//
// Fondo lima ⇒ tinta `--color-on-primary` (#1a1c1d), NUNCA `--color-text-strong`.
// Motivo medido, escrito en theme.css:72-78: los `-soft` son INVARIANTES —el mismo tono
// claro en los 19 temas— mientras que `--color-text-strong` se vuelve BLANCO en los
// cuatro temas oscuros. Escribir con la tinta del tema sobre lima pálido da texto
// invisible justo en la tarjeta que más llama la atención.

import { type ReactNode, useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Button, Card, CardBody, SportTile, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import type { FeedItem } from '../api/contracts/feed.contract';
import { AvatarPersona } from './avatar-persona';

interface WorkoutPostCardProps {
  item: FeedItem;
  liking: boolean;
  /** `true` mientras el panel de comentarios de ESTA publicación está abierto. */
  comentariosAbiertos: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  /**
   * Panel de comentarios, ya montado por el contenedor. Se inyecta en vez de montarlo
   * aquí porque el guard B8 exige que este componente sea puro: nada de `api/` dentro.
   */
  children?: ReactNode;
}

export function WorkoutPostCard({
  item,
  liking,
  comentariosAbiertos,
  onLike,
  onComment,
  children,
}: WorkoutPostCardProps) {
  if (item.kind === 'achievement') {
    return (
      <TarjetaDeLogro
        item={item}
        liking={liking}
        abierto={comentariosAbiertos}
        onLike={onLike}
        onComment={onComment}
      >
        {children}
      </TarjetaDeLogro>
    );
  }

  return (
    <Card
      className="overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-card-border)]"
      data-component-id="CMP-FEED-Publicacion"
      data-kind={item.kind}
    >
      <CardBody className="gap-2.5 px-3.5 py-3.5">
        <Cabecera item={item} />

        {/* EL TÍTULO VA EN NEGRITA Y EN SU PROPIA LÍNEA. En el Figma es lo segundo que
            se lee, después del nombre; estaba pintado como párrafo normal y quedaba por
            debajo en peso visual de la propia cabecera. */}
        {item.text ? (
          <Text
            as="p"
            size="sm"
            weight="bold"
            tone="strong"
            className="leading-snug tracking-tight"
          >
            {item.text}
          </Text>
        ) : null}

        {item.activitySummary ? <Metricas resumen={item.activitySummary} /> : null}

        <PruebaSocial item={item} abierto={comentariosAbiertos} onComment={onComment} />

        <Acciones
          item={item}
          liking={liking}
          abierto={comentariosAbiertos}
          onLike={onLike}
          onComment={onComment}
        />

        {children}
      </CardBody>
    </Card>
  );
}

// ── Tarjeta de logro ─────────────────────────────────────────────────────────

/**
 * El logro NO es una actividad con otro color de fondo.
 *
 * El Figma (`19136:7504`) le da una anatomía propia: baldosa con la medalla a la
 * izquierda, tres líneas de texto —rótulo pequeño, titular, contexto— y el botón
 * «Felicitar» a la DERECHA de la misma fila, no de ancho completo debajo.
 *
 * Antes se pintaba con el mismo esqueleto que la actividad, un lima fuerte de borde y el
 * botón abajo del todo. Resultado medido en pantalla: un bloque lima gigante que se comía
 * la atención de todo el muro, cuando en el Figma es la tarjeta más SUAVE de las cuatro.
 */
function TarjetaDeLogro({
  item,
  liking,
  abierto,
  onLike,
  onComment,
  children,
}: {
  item: FeedItem;
  liking: boolean;
  abierto: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  children?: ReactNode;
}) {
  const animos = textoDeAnimos(item);

  return (
    <Card
      className="overflow-hidden border-none bg-[color:var(--color-primary-soft)] ring-1 ring-[color:var(--color-primary-light)]"
      data-component-id="CMP-FEED-Publicacion"
      data-kind={item.kind}
    >
      <CardBody className="gap-2.5 px-3.5 py-3.5">
        <div className="flex items-start gap-3">
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface)] text-[color:var(--color-olive)]"
            aria-hidden="true"
          >
            <Icon name="trophy" size={22} />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-3xs font-semibold uppercase tracking-wide text-[color:var(--color-olive)]">
              Logro desbloqueado
            </span>
            {item.text ? (
              <p className="text-sm font-bold leading-snug tracking-tight text-[color:var(--color-on-primary)]">
                {item.text}
              </p>
            ) : null}
            <p className="text-xs font-medium text-[color:var(--color-on-primary)] opacity-70">
              {item.author.name} · {hace(item.createdAtUtc)}
            </p>
          </div>

          {/* «Felicitar» a la derecha y en lima macizo, como el S1. Es la misma llamada
              que «Dar ánimos» (`POST feed/:id/like`): se llama distinto porque felicitar
              un logro y animar un entreno no se dicen igual, no porque sean cosas
              distintas. */}
          <Button
            eventId="feed.item.like"
            eventProps={{ itemId: item.id, kind: item.kind }}
            variant="ghost"
            size="sm"
            loading={liking}
            aria-pressed={item.likedByMe}
            iconLeft={<Icon name="star" size={14} />}
            onClick={() => onLike(item)}
            className="shrink-0 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] font-semibold text-[color:var(--color-on-primary)]"
          >
            {item.likedByMe ? 'Felicitado' : 'Felicitar'}
          </Button>
        </div>

        {animos || item.commentCount > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-primary-light)] pt-2.5">
            <span className="text-xs font-medium text-[color:var(--color-on-primary)] opacity-70">
              {animos}
            </span>
            {item.commentCount > 0 ? (
              <Button
                variant="link"
                size="sm"
                eventId="feed.item.comment"
                eventProps={{ itemId: item.id, kind: item.kind }}
                onClick={() => onComment(item)}
              >
                <span className="text-xs font-semibold text-[color:var(--color-olive)]">
                  {abierto ? 'Ocultar comentarios' : verComentarios(item.commentCount)}
                </span>
              </Button>
            ) : null}
          </div>
        ) : null}

        {children}
      </CardBody>
    </Card>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ item }: { item: FeedItem }) {
  // La segunda línea del Figma es «Ciclismo · hace 2 h · Palma de Mallorca». El lugar no
  // está en el contrato, así que quedan deporte y tiempo — y si tampoco hay deporte,
  // queda el tiempo solo, sin un separador huérfano colgando.
  // El deporte llega como code crudo (`running`, `cycling`): el mock los escribe en
  // inglés y el catálogo real usa codes derivados del nombre en español. Sin traducir,
  // el muro ponía «running · 5 jun» en una aplicación en español.
  const deporte = item.activitySummary?.sport;
  const partes = [sportLabelForCode(deporte), hace(item.createdAtUtc)].filter(Boolean);

  return (
    <div className="flex items-center gap-2.5">
      <AvatarPersona
        nombre={item.author.name}
        semilla={item.author.id}
        avatarUrl={item.author.avatarUrl}
        size={36}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Text as="span" family="display" size="sm" weight="bold" tone="strong" truncate>
          {item.author.name}
        </Text>
        <Text as="span" size="xs" tone="muted" truncate>
          {partes.join(' · ')}
        </Text>
      </div>

      {/* LA BALDOSA DE DISCIPLINA. Es la pieza del S1 que más se echaba en falta: sin
          ella, en una lista de ocho publicaciones no se distingue de un vistazo una
          salida en bici de una tirada a pie — hay que leer la línea pequeña de cada una.
          Sale de `activitySummary.sport`, que sí está en el contrato. */}
      {deporte ? (
        <SportTile sport={deporte} size={30} label={sportLabelForCode(deporte) ?? deporte} />
      ) : null}
    </div>
  );
}

// ── Métricas ─────────────────────────────────────────────────────────────────

function Metricas({ resumen }: { resumen: NonNullable<FeedItem['activitySummary']> }) {
  const metricas: Array<{ rotulo: string; valor: string; unidad: string }> = [];

  if (typeof resumen.distanceM === 'number') {
    metricas.push({
      rotulo: 'Distancia',
      valor: (resumen.distanceM / 1000).toFixed(1).replace('.', ','),
      unidad: 'km',
    });
  }
  if (typeof resumen.durationMin === 'number') {
    metricas.push({
      rotulo: 'Tiempo',
      valor: reloj(resumen.durationMin),
      unidad: '',
    });
  }

  if (metricas.length === 0) return null;

  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2">
      {metricas.map((m) => (
        <div key={m.rotulo} className="flex flex-col gap-0.5">
          <dt className="text-3xs font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
            {m.rotulo}
          </dt>
          <dd className="font-display text-base font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
            {m.valor}
            {m.unidad ? (
              <span className="ml-1 text-xs font-normal text-[color:var(--color-text-muted)]">
                {m.unidad}
              </span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 148 min → «2:28». El Figma escribe el tiempo en reloj, no en minutos sueltos. */
function reloj(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

// ── Prueba social ────────────────────────────────────────────────────────────

function PruebaSocial({
  item,
  abierto,
  onComment,
}: {
  item: FeedItem;
  abierto: boolean;
  onComment: (item: FeedItem) => void;
}) {
  const animos = textoDeAnimos(item);
  if (!animos && item.commentCount === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Text as="span" size="xs" tone="muted">
        {animos}
      </Text>
      {item.commentCount > 0 ? (
        <Button
          variant="link"
          size="sm"
          eventId="feed.item.comment"
          eventProps={{ itemId: item.id, kind: item.kind }}
          onClick={() => onComment(item)}
        >
          <span className="text-xs font-semibold text-[color:var(--color-olive)]">
            {abierto ? 'Ocultar comentarios' : verComentarios(item.commentCount)}
          </span>
        </Button>
      ) : null}
    </div>
  );
}

function verComentarios(n: number): string {
  return n === 1 ? 'Ver el comentario' : `Ver los ${n} comentarios`;
}

/**
 * «A ti y a 11 más os gusta» sale del Figma, pero sólo es cierto cuando yo he reaccionado
 * Y hay más gente. Los cuatro casos se escriben distintos porque «A ti y a 0 más» es
 * exactamente el tipo de frase que delata que nadie miró el estado con un solo dato.
 */
function textoDeAnimos(item: FeedItem): string {
  const otros = item.likedByMe ? item.likeCount - 1 : item.likeCount;
  const esLogro = item.kind === 'achievement';

  if (item.likedByMe && otros <= 0) return esLogro ? 'Le has felicitado' : 'Le has dado ánimos';
  if (item.likedByMe) return `Tú y ${otros} ${otros === 1 ? 'persona más' : 'personas más'}`;
  if (otros <= 0) return '';
  if (esLogro) return `${otros} ${otros === 1 ? 'felicitación' : 'felicitaciones'}`;
  return `${otros} ${otros === 1 ? 'persona le ha dado ánimos' : 'personas le han dado ánimos'}`;
}

// ── Acciones ─────────────────────────────────────────────────────────────────

function Acciones({
  item,
  liking,
  abierto,
  onLike,
  onComment,
}: {
  item: FeedItem;
  liking: boolean;
  abierto: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
}) {
  // EL LIMA ES LA LLAMADA A LA ACCIÓN, NO LA MARCA DE «YA HECHO».
  //
  // Sin reaccionar = lima pálido con borde lima (invita) · ya reaccionado = lima macizo
  // (confirma). Los dos con tinta `--color-on-primary`, nunca verde sobre verde.
  //
  // LOS TRES AL MISMO ANCHO, que es como los pinta el S1. Con dos botones al 50 % cada
  // uno la fila parecía un diálogo de confirmar/cancelar, no una barra de acciones.
  const base = 'flex-1 rounded-[var(--radius-pill)] font-semibold';
  const animoPendiente = `${base} border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)]`;
  const animoHecho = `${base} bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]`;
  const contorno = `${base} border border-[color:var(--color-card-border)] text-[color:var(--color-text-strong)]`;

  return (
    <div className="flex items-center gap-2 border-t border-[color:var(--color-border-soft)] pt-2.5">
      <Button
        eventId="feed.item.like"
        eventProps={{ itemId: item.id, kind: item.kind }}
        variant="ghost"
        size="sm"
        loading={liking}
        aria-pressed={item.likedByMe}
        iconLeft={<Icon name="flame" size={14} />}
        onClick={() => onLike(item)}
        className={item.likedByMe ? animoHecho : animoPendiente}
      >
        Dar ánimos
      </Button>

      <Button
        eventId="feed.item.comment"
        eventProps={{ itemId: item.id, kind: item.kind }}
        variant="ghost"
        size="sm"
        aria-expanded={abierto}
        iconLeft={<Icon name="message" size={14} />}
        onClick={() => onComment(item)}
        className={contorno}
      >
        Comentar
      </Button>

      <Compartir item={item} className={contorno} />
    </div>
  );
}

/**
 * Compartir — el tercer botón del S1, y el único de los suyos que se puede cumplir hoy.
 *
 * No necesita servidor: comparte el enlace a ESTA publicación con el menú del sistema
 * (`navigator.share`, que es lo que sale en el móvil) y, donde no existe, copia el enlace
 * al portapapeles y lo dice. El ancla `#publicacion-<id>` la pone la lista del muro, así
 * que el enlace lleva de verdad a la publicación y no sólo a la pantalla.
 *
 * Las dos vías pueden fallar —el usuario cancela el diálogo del sistema, o el navegador
 * niega el portapapeles sin permiso— y las dos se tratan: cancelar no es un error que
 * haya que anunciar, pero un fallo del portapapeles sí, porque si no el botón parece que
 * ha copiado y no ha copiado nada.
 */
function Compartir({ item, className }: { item: FeedItem; className: string }) {
  const [estado, setEstado] = useState<'listo' | 'copiado' | 'fallo'>('listo');

  const compartir = async () => {
    const url =
      typeof window === 'undefined'
        ? ''
        : `${window.location.origin}${window.location.pathname}#publicacion-${item.id}`;

    const nav = typeof navigator === 'undefined' ? undefined : navigator;

    if (nav?.share) {
      try {
        await nav.share({
          title: item.author.name,
          text: item.text ?? undefined,
          url,
        });
        return;
      } catch {
        // Cancelar el diálogo del sistema lanza igual que un fallo real. No se anuncia
        // nada: quien cancela ya sabe que ha cancelado.
        return;
      }
    }

    try {
      await nav?.clipboard?.writeText(url);
      setEstado('copiado');
      window.setTimeout(() => setEstado('listo'), 2200);
    } catch {
      setEstado('fallo');
      window.setTimeout(() => setEstado('listo'), 2600);
    }
  };

  const rotulo =
    estado === 'copiado' ? 'Enlace copiado' : estado === 'fallo' ? 'No se pudo' : 'Compartir';

  return (
    <Button
      eventId="feed.item.share"
      eventProps={{ itemId: item.id, kind: item.kind }}
      variant="ghost"
      size="sm"
      iconLeft={<Icon name={estado === 'copiado' ? 'check' : 'share'} size={14} />}
      onClick={compartir}
      className={className}
    >
      {rotulo}
    </Button>
  );
}
