'use client';

// Tarjeta de una publicación del muro — Figma S1 (19135:7401).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE PINTA Y QUÉ NO, Y POR QUÉ
//
// El Figma dibuja CUATRO tipos de publicación: actividad, logro, reto del club y ruta
// guardada. El contrato solo tiene tres valores de `kind` (`activity` | `achievement` |
// `post`, feed.contract.ts:44), así que aquí hay tres. El reto del club y la ruta
// guardada NO se pintan: no hay ningún campo del que sacarlos, y una tarjeta bonita
// alimentada de aire es exactamente lo que no se pide.
//
// Por el mismo motivo faltan, a propósito, cosas que sí están en el Figma:
//   · DESNIVEL — el resumen de actividad trae `sport`, `distanceM`, `durationMin` y
//     `date`. Desnivel no existe. Se pintan DOS métricas, no tres.
//   · La barra de distribución de zonas («34 % en Z3») — no hay zonas en el contrato.
//   · La rejilla de fotos — no hay fotos en el contrato.
//   · «Compartir» y «Guardar» — no existe endpoint para ninguna de las dos. Un botón
//     que no hace nada es peor que no tener el botón.
//   · El menú «···» de la esquina — no hay ninguna acción que ofrecer todavía.
//
// Lo que SÍ está entero: autor con avatar, tipo, texto, las dos métricas reales, los
// contadores, y las dos únicas acciones que llegan al backend de verdad — dar ánimos
// (`POST feed/:id/like`) y comentar (`POST feed/:id/comment`).
//
// ─────────────────────────────────────────────────────────────────────────────
// LA REGLA DEL VERDE
//
// Fondo lima ⇒ tinta `--color-on-primary` (#1a1c1d), NUNCA `--color-text-strong`.
// Motivo medido, escrito en theme.css:72-78: los `-soft` son INVARIANTES —el mismo tono
// claro en los 19 temas— mientras que `--color-text-strong` se vuelve BLANCO en los
// cuatro temas oscuros. Escribir con la tinta del tema sobre lima pálido da texto
// invisible justo en la tarjeta que más llama la atención.

import type { ReactNode } from 'react';

import { Icon } from '@/components/ui/icon';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Button, Card, CardBody, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import type { FeedItem } from '../api/contracts/feed.contract';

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
  const esLogro = item.kind === 'achievement';

  return (
    <Card
      className={
        esLogro
          ? 'overflow-hidden border-none bg-[color:var(--color-primary-soft)] ring-1 ring-[color:var(--color-primary)]'
          : 'overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]'
      }
      data-component-id="CMP-FEED-Publicacion"
      data-kind={item.kind}
    >
      <CardBody className="gap-3 px-5 py-4">
        <Cabecera item={item} esLogro={esLogro} />

        {item.text ? (
          <Text
            as="p"
            size={esLogro ? 'lg' : 'base'}
            weight={esLogro ? 'bold' : 'regular'}
            className={
              esLogro
                ? 'leading-snug tracking-tight text-[color:var(--color-on-primary)]'
                : 'leading-relaxed text-[color:var(--color-text-strong)]'
            }
          >
            {item.text}
          </Text>
        ) : null}

        {item.activitySummary ? <Metricas resumen={item.activitySummary} /> : null}

        <PruebaSocial item={item} abierto={comentariosAbiertos} onComment={onComment} />

        <Acciones
          item={item}
          liking={liking}
          esLogro={esLogro}
          abierto={comentariosAbiertos}
          onLike={onLike}
          onComment={onComment}
        />

        {children}
      </CardBody>
    </Card>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ item, esLogro }: { item: FeedItem; esLogro: boolean }) {
  // La segunda línea del Figma es «Ciclismo · hace 2 h · Palma de Mallorca». El lugar no
  // está en el contrato, así que quedan deporte y tiempo — y si tampoco hay deporte,
  // queda el tiempo solo, sin un separador huérfano colgando.
  // El deporte llega como code crudo (`running`, `cycling`): el mock los escribe en
  // ingles y el catalogo real usa codes derivados del nombre en espanol. Sin traducir,
  // el muro ponia «running · 5 jun» en una aplicacion en espanol.
  const partes = [sportLabelForCode(item.activitySummary?.sport), hace(item.createdAtUtc)].filter(
    Boolean,
  );

  return (
    <div className="flex items-center gap-3">
      <Avatar item={item} esLogro={esLogro} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text as="span" family="display" size="base" weight="bold" tone="strong" truncate>
          {item.author.name}
        </Text>
        <Text as="span" size="xs" tone="muted" truncate>
          {esLogro ? `Logro desbloqueado · ${hace(item.createdAtUtc)}` : partes.join(' · ')}
        </Text>
      </div>
    </div>
  );
}

function Avatar({ item, esLogro }: { item: FeedItem; esLogro: boolean }) {
  if (esLogro) {
    // El Figma no pone la cara del atleta en la tarjeta de logro: pone una medalla en
    // tesela. Es lo que distingue el tipo de un vistazo, sin leer nada.
    return (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface)] text-[color:var(--color-olive)]">
        <Icon name="trophy" size={22} />
      </span>
    );
  }

  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]">
      {item.author.avatarUrl ? (
        // Foto remota de un tercero, con tamaño fijo y conocido.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.author.avatarUrl} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <Icon name="profile" size={20} />
      )}
    </span>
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
    metricas.push({ rotulo: 'Tiempo', valor: reloj(resumen.durationMin), unidad: '' });
  }

  if (metricas.length === 0) return null;

  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2">
      {metricas.map((m) => (
        <div key={m.rotulo} className="flex flex-col gap-0.5">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
            {m.rotulo}
          </dt>
          <dd className="font-display text-xl font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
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
 * «A ti y a 11 más os gusta» sale del Figma, pero solo es cierto cuando yo he reaccionado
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
  esLogro,
  abierto,
  onLike,
  onComment,
}: {
  item: FeedItem;
  liking: boolean;
  esLogro: boolean;
  abierto: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
}) {
  // Lima macizo con tinta casi negra cuando ya has reaccionado; contorno cuando no. Las
  // dos son el MISMO endpoint (`POST feed/:id/like`), que alterna: el Figma las llama
  // «Dar ánimos» en una actividad y «Felicitar» en un logro porque felicitar un logro y
  // animar un entreno no se dicen igual, no porque sean cosas distintas.
  const rotuloAnimo = esLogro ? 'Felicitar' : 'Dar ánimos';

  // EL LIMA ES LA LLAMADA A LA ACCION, NO LA MARCA DE «YA HECHO».
  //
  // La primera version lo tenia al reves —contorno gris sin reaccionar, lima macizo una
  // vez reaccionado— y eso invierte el sentido del color: el boton mas llamativo era el
  // que ya no hay que pulsar. En el S1 «Dar animos» aparece en lima palido con borde
  // lima ANTES de pulsarlo, que es la invitacion; «Felicitar» va en lima macizo.
  //
  // Aqui: sin reaccionar = lima palido con borde lima (invita) · ya reaccionado = lima
  // macizo (confirma). Los dos con tinta `--color-on-primary`, nunca verde sobre verde.
  const base = 'flex-1 rounded-[var(--radius-pill)] font-semibold';
  const animoPendiente = `${base} border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)]`;
  const animoHecho = `${base} bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]`;
  const contorno = `${base} border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]`;

  return (
    <div className="flex items-center gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
      <Button
        eventId="feed.item.like"
        eventProps={{ itemId: item.id, kind: item.kind }}
        variant="ghost"
        size="sm"
        loading={liking}
        aria-pressed={item.likedByMe}
        iconLeft={<Icon name={esLogro ? 'star' : 'flame'} size={16} />}
        onClick={() => onLike(item)}
        className={item.likedByMe ? animoHecho : animoPendiente}
      >
        {rotuloAnimo}
      </Button>

      <Button
        eventId="feed.item.comment"
        eventProps={{ itemId: item.id, kind: item.kind }}
        variant="ghost"
        size="sm"
        aria-expanded={abierto}
        iconLeft={<Icon name="message" size={16} />}
        onClick={() => onComment(item)}
        className={contorno}
      >
        Comentar
      </Button>
    </div>
  );
}
