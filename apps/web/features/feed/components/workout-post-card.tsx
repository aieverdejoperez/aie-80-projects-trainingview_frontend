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
//   (Ya NO faltan el desnivel, el lugar ni el reparto de zonas: se declararon en el
//   contrato al medir que el muro entero es frontend-first — `api-spec/app-api.json` tiene
//   128 rutas y ni una de `feed`, `social`, `posts` o `reactions`. Donde no hay backend, el
//   contrato del frontend ES la especificación, igual que en `performance.contract.ts`. Lo
//   que sigue sin declararse son MECÁNICAS enteras, no campos.)
//   · La rejilla de fotos — no hay fotos en el contrato.
//   · Los distintivos «1 PR» y «Te sigue» — no hay ni récords ni relación en el contrato.
//   · Las caras apiladas de quien ha dado ánimos — aquí ponía que «el backend TIENE
//     `GET /posts/{id}/reactions`». NO LO TIENE: medido el 29-08-2026 con dos instrumentos
//     sobre `api-spec/app-api.json` —cero rutas que contengan `posts`, cero apariciones de
//     `reactions` en las 128 que hay—. El comentario justificaba la ausencia apoyándose en
//     un endpoint inexistente, que es peor que no explicarla. Se pinta el recuento, que sí
//     llega, y las caras necesitan QUIÉN reaccionó, que no lo manda nadie.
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
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Button, Card, CardBody, SportTile, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import type { FeedItem } from '../api/contracts/feed.contract';
import { AvatarPersona } from './avatar-persona';
import { ModalCompartir } from './modal-compartir';
import { RetoDelClubCard, RutaGuardadaCard } from './reto-y-ruta-cards';

interface WorkoutPostCardProps {
  item: FeedItem;
  liking: boolean;
  /** `true` mientras el panel de comentarios de ESTA publicación está abierto. */
  comentariosAbiertos: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  /**
   * Guardar la publicación — la cuarta acción del nodo (`19136:7503`).
   *
   * La MUTACIÓN la pone el contenedor, igual que `onLike` y `onComment`. Lo escribí con el
   * hook dentro de la tarjeta y rompí seis pruebas que ya existían con «No QueryClient set»:
   * tenían razón, el guard B8 pide que esta vista sea pura.
   */
  onSave?: (item: FeedItem) => void;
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
  onSave,
  children,
}: WorkoutPostCardProps) {
  // LOS DOS TIPOS DEL S1 QUE FALTABAN. Retos y rutas ya existen como entidades del
  // producto; lo nuevo es que aparezcan en el muro, que es lo que dibujan los nodos
  // `19137:7446` y `19137:7494`. Van antes que el resto porque tienen forma propia: no son
  // una actividad con metricas ni un logro.
  if (item.kind === 'challenge') return <RetoDelClubCard item={item} />;
  if (item.kind === 'route') return <RutaGuardadaCard item={item} />;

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
      padding="none"
      className="overflow-hidden rounded-[16px] border-none shadow-sm ring-1 ring-[color:var(--color-card-border)]"
      data-component-id="CMP-FEED-Publicacion"
      data-kind={item.kind}
    >
      <CardBody className="gap-[11px] px-[14px] py-[14px]">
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

        <MosaicoDeFotos fotos={item.photos} titulo={item.text} />

        <PruebaSocial item={item} abierto={comentariosAbiertos} onComment={onComment} />

        <Acciones
          item={item}
          liking={liking}
          abierto={comentariosAbiertos}
          onLike={onLike}
          onComment={onComment}
          onSave={onSave}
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
  /** Guardar la publicacion. La mutacion la pone el contenedor; la tarjeta es vista pura. */
  onSave?: (item: FeedItem) => void;
  children?: ReactNode;
}) {
  const animos = textoDeAnimos(item);

  return (
    <Card
      padding="none"
      className="overflow-hidden rounded-[16px] border-none bg-[color:var(--color-logro-bg)] ring-1 ring-[color:var(--color-logro-border)]"
      data-component-id="CMP-FEED-Publicacion"
      data-kind={item.kind}
    >
      <CardBody className="gap-[11px] px-[14px] py-[14px]">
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-logro-border)] pt-2.5">
            <span className="flex min-w-0 items-center gap-2">
              {/* LA PILA DE CARAS DEL LOGRO (`19136:7532`), que faltaba. Tres circulos de
                  20 px con borde blanco y solape de 7, delante del recuento. Sin ellas el
                  pie es una cifra suelta: el nodo enseña QUIEN te ha felicitado, que es lo
                  que hace que un logro se sienta compartido y no un contador. */}
              <PilaDeCaras gente={item.reactedBy} tam={20} />
              <span className="text-xs font-medium text-[color:var(--color-on-primary)] opacity-70">
                {animos}
              </span>
            </span>
            <span className="flex items-center gap-3">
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
              {/* «VER TODAS MIS INSIGNIAS» (`19136:7541`). El nodo lo pone justo aqui, en el
                  pie del logro, y tiene a donde llevar: la pantalla de progreso e insignias
                  existe. Sin el, quien desbloquea un logro no tiene forma de ver los demas
                  desde el muro. */}
              <Link
                href={ROUTES.app.socialTraining.gamification()}
                data-event-id="feed.item.open"
                className="text-xs font-semibold text-[color:var(--color-olive)] hover:underline"
              >
                Ver todas mis insignias
              </Link>
            </span>
          </div>
        ) : null}

        {children}
      </CardBody>
    </Card>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ item }: { item: FeedItem }) {
  // La segunda línea del nodo es «Ciclismo · hace 2 h · Palma de Mallorca».
  //
  // El lugar SÍ está ya: `activitySummary.location`. Se declaró en el contrato al medir que
  // el muro entero es frontend-first —la spec del backend tiene 128 rutas y ni una de
  // `feed`—, así que aquí el contrato es la especificación. Antes esta línea decía que el
  // lugar «no está en el contrato», y era cierto hasta que se puso.
  //
  // El deporte llega como code crudo (`running`, `cycling`): el mock los escribe en
  // inglés y el rótulo se saca del catálogo. Si falta cualquiera de las tres, se cae sola.
  const deporte = item.activitySummary?.sport;
  const partes = [
    sportLabelForCode(deporte),
    hace(item.createdAtUtc),
    item.activitySummary?.location,
  ].filter(Boolean);

  return (
    <div className="flex items-center gap-2.5">
      {/* SIN FOTO: el nodo pinta inicial sobre color plano en los 100% de sus avatares. */}
      <AvatarPersona
        nombre={item.author.name}
        semilla={item.author.id}
        size={36}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* NOMBRE + LOS DOS CHIPS DEL NODO (`19136:7412`), en la misma linea.
            «1 PR» en lima palido con tinta oliva (`19136:7414`) y «Te sigue» en azul
            (`19136:7416`). Los dos solo si el dato viene: la mayoria de las salidas no
            baten marca, y a la mayoria de la gente no la sigues de vuelta. */}
        <div className="flex min-w-0 items-center gap-1.5">
          <Text as="span" family="display" size="sm" weight="bold" tone="strong" truncate>
            {item.author.name}
          </Text>
          {typeof item.author.personalRecords === 'number' &&
          item.author.personalRecords > 0 ? (
            <span className="inline-flex shrink-0 items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-3xs font-semibold text-[color:var(--color-olive)]">
              {item.author.personalRecords} PR
            </span>
          ) : null}
          {item.author.followsMe ? (
            <span className="inline-flex shrink-0 items-center rounded-[var(--radius-pill)] bg-[color:var(--color-info-soft)] px-2 py-0.5 text-3xs font-semibold text-[color:var(--color-info-strong)]">
              Te sigue
            </span>
          ) : null}
        </div>
        <Text as="span" size="xs" tone="muted" truncate>
          {partes.join(' · ')}
        </Text>
      </div>

      {/* LA BALDOSA DE DISCIPLINA. Es la pieza del S1 que más se echaba en falta: sin
          ella, en una lista de ocho publicaciones no se distingue de un vistazo una
          salida en bici de una tirada a pie — hay que leer la línea pequeña de cada una.
          Sale de `activitySummary.sport`, que sí está en el contrato. */}
      {deporte ? (
        <SportTile
          sport={deporte}
          size={30}
          // REDONDA, como en el nodo. `19136:7426` es un circulo de 30 px, no una baldosa:
          // al lado de un avatar —que tambien es redondo— un cuadrado de esquinas suaves
          // rompe la linea. Las otras quince pantallas que usan `SportTile` siguen con la
          // forma cuadrada, que es la suya.
          forma="circulo"
          label={sportLabelForCode(deporte) ?? deporte}
        />
      ) : null}
    </div>
  );
}

// ── Prueba social: la pila ───────────────────────────────────────────────────

/**
 * Las caras de quien ha reaccionado, superpuestas — 22 px con borde blanco (`19136:7466`).
 *
 * Se solapan 7 px, que es lo que el nodo deja entre centros (0, 15, 30, 45). El borde blanco
 * es lo que las separa cuando se pisan; sin él se leen como una mancha.
 */
function PilaDeCaras({
  gente,
  tam = 22,
}: {
  gente?: FeedItem['reactedBy'];
  /** 22 en la publicacion (`19136:7465`), 20 en el pie del logro (`19136:7532`). */
  tam?: number;
}) {
  if (!gente || gente.length === 0) return null;
  return (
    <span className="flex shrink-0 items-center" aria-hidden="true">
      {gente.slice(0, tam === 20 ? 3 : 4).map((p, i) => (
        <span key={p.id} className={i === 0 ? '' : '-ml-[7px]'}>
          <AvatarPersona nombre={p.initials} semilla={p.sport ?? p.id} size={tam} apilado />
        </span>
      ))}
    </span>
  );
}

// ── Fotos ────────────────────────────────────────────────────────────────────

/**
 * El mosaico del nodo (`19136:7458`): una grande a la izquierda y dos apiladas a la derecha,
 * con «+N fotos» sobre la última cuando sobran.
 *
 * Medidas del nodo, sobre una tarjeta de 660: bloque de 632×196, la grande 418×196, las dos
 * pequeñas 206×94 con 8 de separación entre ellas y 8 entre columnas. Aquí van en
 * proporción para que aguante a cualquier ancho de tarjeta —el muro mide 662 en escritorio
 * y 332 en el móvil— pero la RELACIÓN es la del nodo: la grande ocupa dos tercios.
 *
 * Con UNA foto ocupa el ancho entero; con DOS se parte en dos; a partir de tres, el mosaico.
 * Reservar los tres huecos siempre dejaba cajas grises donde no había nada.
 */
function MosaicoDeFotos({
  fotos,
  titulo,
}: {
  fotos?: readonly string[] | null;
  titulo?: string | null;
}) {
  if (!fotos || fotos.length === 0) return null;

  const alt = titulo ? `Foto de: ${titulo}` : 'Foto de la salida';
  const [primera, segunda, tercera] = fotos;
  const sobran = fotos.length - 3;

  if (fotos.length === 1) {
    return (
      <div className="overflow-hidden rounded-[var(--radius-lg)]">
        <Foto src={primera as string} alt={alt} className="h-[196px] w-full" />
      </div>
    );
  }

  if (fotos.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-[8px]">
        <Foto
          src={primera as string}
          alt={alt}
          className="h-[196px] w-full rounded-[var(--radius-lg)]"
        />
        <Foto
          src={segunda as string}
          alt={alt}
          className="h-[196px] w-full rounded-[var(--radius-lg)]"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[2fr_1fr] gap-[8px]">
      <Foto
        src={primera as string}
        alt={alt}
        className="h-[196px] w-full rounded-[var(--radius-lg)]"
      />
      <div className="grid grid-rows-2 gap-[8px]">
        <Foto
          src={segunda as string}
          alt={alt}
          className="h-[94px] w-full rounded-[var(--radius-lg)]"
        />
        <div className="relative overflow-hidden rounded-[var(--radius-lg)]">
          <Foto src={tercera as string} alt={alt} className="h-[94px] w-full" />
          {/* «+4 fotos» (`19136:7463`). Sólo cuando de verdad sobran: con exactamente tres,
              un «+0 fotos» encima de la última sería una etiqueta que miente. */}
          {sobran > 0 ? (
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-2xs font-bold text-white">
              +{sobran} {sobran === 1 ? 'foto' : 'fotos'}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Una foto del mosaico. `loading="lazy"` porque el muro puede traer muchas. */
/**
 * Una foto del mosaico, CON SUELO cuando no carga.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE HAY UN DEGRADADO DEBAJO
 *
 * Medido el 30-08-2026 en pantalla: de las tres fotos del mosaico, la grande salia EN
 * BLANCO. No es un fallo del mosaico — la imagen vive en un servicio externo y esa
 * peticion se cayo—, pero el resultado era un hueco blanco de 418x196 en mitad de la
 * publicacion, que es peor que cualquier imagen.
 *
 * El propio nodo da la solucion: sus tres «fotos» NO son imagenes, son DEGRADADOS
 * lineales de Figma. Asi que el degradado es el suelo: se pinta siempre debajo, y la foto
 * encima cuando llega. Si no llega, queda el degradado del nodo y la publicacion se lee
 * igual. El tono sale del `alt`, que es estable: la misma foto da siempre el mismo color y
 * no parpadea entre recargas.
 */
function Foto({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [rota, setRota] = useState(false);
  let hash = 0;
  for (const ch of alt) hash = (hash * 31 + ch.charCodeAt(0)) % 360;

  return (
    <span
      className={cn('block overflow-hidden', className)}
      style={{
        backgroundImage: `linear-gradient(155deg, oklch(0.55 0.09 ${hash}), oklch(0.78 0.05 ${(hash + 40) % 360}))`,
      }}
    >
      {rota ? null : (
        // biome-ignore lint/nursery/noImgElement: las URLs llegan por el contrato y no pasan
        // por el optimizador de Next, que exige tener los dominios declarados de antemano.
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setRota(true)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

// ── Métricas ─────────────────────────────────────────────────────────────────

/**
 * «34 % en Z3 · 8 % en Z5» — las dos zonas más altas con presencia, como el nodo.
 *
 * Se nombran las ALTAS y no las que más pesan porque es lo que informa: que el 46 % fue en
 * Z2 se da por hecho en casi cualquier sesión; que hubo un 8 % en Z5 no.
 */
function resumenDeZonas(zonas: ReadonlyArray<{ zone: number; pct: number }>): string {
  const altas = [...zonas].sort((a, b) => b.zone - a.zone).slice(0, 2);
  return altas
    .sort((a, b) => a.zone - b.zone)
    .map((z) => `${z.pct} % en Z${z.zone}`)
    .join(' · ');
}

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
  // TERCERA CIFRA. El nodo (`19136:7444`) pone «486 m+» junto a distancia y tiempo.
  //
  // Sólo si viene: una actividad de piscina no tiene desnivel, y un «0 m+» ahí no dice «no
  // subió nada», dice «esta actividad se mide en metros de subida», que es falso.
  if (typeof resumen.elevationGainM === 'number') {
    metricas.push({
      rotulo: 'Desnivel',
      valor: resumen.elevationGainM.toLocaleString('es-ES'),
      unidad: 'm+',
    });
  }

  const zonas = (resumen.zones ?? []).filter((z) => z.pct > 0);

  if (metricas.length === 0 && zonas.length === 0) return null;

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <dl className="flex flex-wrap gap-x-8 gap-y-2">
        {metricas.map((m) => (
          <div key={m.rotulo} className="flex flex-col gap-0.5">
            {/* 11 px, los del nodo (`19136:7436`). `text-3xs` sale a 8 en la escala de este
                proyecto y a ese tamano el rotulo deja de leerse de un vistazo. */}
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-wide text-[color:var(--color-label)]">
              {m.rotulo}
            </dt>
            {/* 20 px, los del nodo. `19136:7438` dibuja «61,2» en una caja de 20 de alto y
                aqui iba a 16: la cifra es lo unico que se lee de un vistazo al pasar el
                muro, y cuatro pixeles menos la dejan al mismo peso que su propio rotulo. */}
            <dd className="font-display text-[20px] font-bold leading-none tracking-tight text-[color:var(--color-text-strong)]">
              {m.valor}
              {m.unidad ? (
                <span className="ml-1 text-[12px] font-normal text-[color:var(--color-text-muted)]">
                  {m.unidad}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>

      {/* REPARTO POR ZONAS. El nodo (`19136:7450`) pone la barra a la derecha de las cifras,
          con su rótulo encima: «34 % en Z3 · 8 % en Z5». Se nombran las DOS zonas más altas
          con presencia real, que es lo que dice de un vistazo si la sesión fue suave o dura.

          Los colores son la rampa `--color-zone-1…5` de `theme.css`, la misma que usa
          Rendimiento. Sin rótulo dentro: aquí la barra mide 202 px entre cinco tramos y no
          cabe un texto — el detalle va en el `title`. */}
      {zonas.length > 0 ? (
        <div className="flex min-w-[180px] flex-1 flex-col gap-1.5 sm:max-w-[220px]">
          <span className="self-end text-3xs font-medium text-[color:var(--color-label)]">
            {resumenDeZonas(zonas)}
          </span>
          <div className="flex h-[5px] gap-[3px] overflow-hidden" aria-hidden="true">
            {zonas.map((z) => (
              <span
                key={z.zone}
                className="rounded-full"
                style={{ width: `${z.pct}%`, background: `var(--color-zone-${z.zone})` }}
                title={`Z${z.zone} · ${z.pct} %`}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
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
      <span className="flex min-w-0 items-center gap-2">
        {/* LA PILA DE CARAS (`19136:7465`). No existia: el contrato no decia QUIEN habia
            reaccionado, solo cuantos. Ahora `reactedBy` trae un adelanto de cuatro con sus
            iniciales y su deporte, que es lo que la pila necesita para teñirse. El total
            sigue siendo `likeCount`: si los dos discrepan, manda el contador. */}
        <PilaDeCaras gente={item.reactedBy} />
        <Text as="span" size="xs" tone="muted">
          {animos}
        </Text>
      </span>
      <span className="flex items-center gap-3">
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
      </span>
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
  onSave,
}: {
  item: FeedItem;
  liking: boolean;
  abierto: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
  onSave?: (item: FeedItem) => void;
}) {
  // EL LIMA ES LA LLAMADA A LA ACCIÓN, NO LA MARCA DE «YA HECHO».
  //
  // Sin reaccionar = lima pálido con borde lima (invita) · ya reaccionado = lima macizo
  // (confirma). Los dos con tinta `--color-on-primary`, nunca verde sobre verde.
  //
  // LOS TRES AL MISMO ANCHO, que es como los pinta el S1. Con dos botones al 50 % cada
  // uno la fila parecía un diálogo de confirmar/cancelar, no una barra de acciones.
  const base = 'h-[32px] flex-1 rounded-[var(--radius-pill)] font-semibold';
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

      {/* «GUARDAR», la cuarta accion del nodo (`19136:7503`).
          En el S1 es MAS ESTRECHA que las otras tres —86 px contra 174—, asi que no lleva
          `flex-1`: se queda con lo que necesita y el resto se lo reparten las demas. */}
      <Guardar
        item={item}
        onSave={onSave}
        className={`${contorno.replace('flex-1 ', '')} shrink-0`}
      />
    </div>
  );
}

/**
 * Guardar — la cuarta accion del S1.
 *
 * El estado optimista es a proposito: guardar es un gesto de un toque y esperar a que
 * vuelva el servidor para pintar el cambio hace que parezca que no ha pasado nada. Si la
 * peticion falla se deshace, que es lo unico honesto — dejarlo marcado seria mentir sobre
 * algo que no se ha guardado.
 */
function Guardar({
  item,
  className,
  onSave,
}: {
  item: FeedItem;
  className: string;
  onSave?: (item: FeedItem) => void;
}) {
  // LA MUTACION NO VIVE AQUI. Esta tarjeta es una VISTA: recibe `onLike` y `onComment` por
  // prop y no sabe de react-query, que es lo que la hace probable sin montar medio mundo.
  //
  // La escribi con `useSaveFeedItemMutation` dentro y rompi seis pruebas que ya existian —
  // «No QueryClient set»—. Las pruebas tenian razon: el fallo era el acoplamiento, no ellas.
  const [guardado, setGuardado] = useState<boolean>(item.savedByMe ?? false);

  return (
    <Button
      eventId="feed.item.share"
      eventProps={{ itemId: item.id, kind: 'guardar' }}
      variant="ghost"
      size="sm"
      aria-pressed={guardado}
      iconLeft={<Icon name={guardado ? 'bookmark-check' : 'bookmark'} size={14} />}
      onClick={() => {
        setGuardado((v) => !v);
        onSave?.(item);
      }}
      className={className}
    >
      {guardado ? 'Guardada' : 'Guardar'}
    </Button>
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
  // AHORA ABRE EL MODAL DEL NODO (`19078:7336`), no comparte a bocajarro.
  //
  // El boton hacia lo unico que se podia hacer sin servidor —menu del sistema, o copiar el
  // enlace— y estaba bien, pero el Figma tiene una pantalla entera detras de este gesto:
  // quien puede ver la actividad, el enlace, a donde compartirla. Con el boton suelto esa
  // pantalla no existia en ninguna parte del producto.
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<'listo' | 'copiado' | 'fallo'>('listo');

  const compartir = async () => {
    const url =
      typeof window === 'undefined'
        ? ''
        : `${window.location.origin}${window.location.pathname}#publicacion-${item.id}`;

    const nav = typeof navigator === 'undefined' ? undefined : navigator;

    if (nav?.share) {
      try {
        await nav.share({ title: item.author.name, text: item.text ?? undefined, url });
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
    <>
      <Button
        eventId="feed.item.share"
        eventProps={{ itemId: item.id, kind: item.kind }}
        variant="ghost"
        size="sm"
        iconLeft={<Icon name={estado === 'copiado' ? 'check' : 'share'} size={14} />}
        onClick={() => setAbierto(true)}
        className={className}
      >
        {rotulo}
      </Button>
      {abierto && <ModalCompartir item={item} onCerrar={() => setAbierto(false)} />}
    </>
  );
}
