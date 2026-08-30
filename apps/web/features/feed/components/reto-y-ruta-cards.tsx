'use client';

// Los dos tipos de publicación del S1 que faltaban: RETO DEL CLUB y RUTA GUARDADA.
//
// ─────────────────────────────────────────────────────────────────────────────
// DE DÓNDE SALEN, Y QUÉ SE QUEDA FUERA
//
// Nodos `19137:7446` (reto) y `19137:7494` (ruta). No son mecánicas inventadas: retos y
// rutas YA existen como entidades del producto, con endpoint propio
// (`social-training/challenges` y `/routes`) y con sus pantallas. Lo único nuevo es que
// puedan aparecer en el muro, que es justo lo que el nodo dibuja.
//
// Lo que el Figma pide y NO existe en ninguno de los dos contratos, y por tanto no se
// escribe —ni se inventa, ni se deja un hueco mudo—:
//
//   RETO   · «vas 4º de 22» ......... no hay puesto en la clasificación
//          · la descripción larga ... `TrainingChallenge` no tiene texto libre
//          · «18 DEL CLUB» ......... hay participantes, pero no de qué club son
//   RUTA   · «MALLORCA» ............. no hay región
//          · «Dureza alta» ......... hay `surface` (road/trail/mixed), que es otra cosa
//          · «#tramuntana» ......... no existen etiquetas en el producto
//          · «12 personas que sigues la han hecho · mejor tiempo de Ana Ribas»
//                                     ... no hay a quién sigo ni tiempos por ruta
//
// Lo que sí se cumple entero: nombre, objetivo con su unidad, avance real con su barra,
// participantes, cuándo termina, y para la ruta distancia, desnivel, superficie y si ya la
// tengo guardada.

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Card, CardBody, SportTile, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import type { FeedItem } from '../api/contracts/feed.contract';
import { AvatarPersona } from './avatar-persona';

/** «hace 5 h» y el nombre de quien publica, la cabecera común de los dos nodos. */
function Cabecera({
  item,
  chip,
  accion,
}: {
  item: FeedItem;
  chip?: string;
  accion: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <AvatarPersona
        nombre={item.author.name}
        semilla={item.author.id}
        avatarUrl={item.author.avatarUrl}
        size={36}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
            {item.author.name}
          </span>
          {chip ? (
            <span className="shrink-0 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
              {chip}
            </span>
          ) : null}
        </span>
        <span className="text-xs text-[color:var(--color-text-muted)]">
          {accion} · {hace(item.createdAtUtc)}
        </span>
      </div>
    </div>
  );
}

// ─── RETO DEL CLUB (`19137:7446`) ────────────────────────────────────────────

export function RetoDelClubCard({ item }: { item: FeedItem }) {
  const reto = item.challenge;
  if (!reto) return null;

  const hecho = reto.progress ?? 0;
  // Acotado al 100: un objetivo superado no pinta una barra del 130 %, igual que en la
  // tarjeta «Comunidad» del inicio.
  const pct = reto.goal > 0 ? Math.min(100, Math.round((hecho / reto.goal) * 100)) : 0;
  const quedan = Math.max(0, reto.goal - hecho);
  const dias = diasHasta(reto.endAtUtc);

  return (
    <Card data-component-id="CMP-FEED-Reto" data-figma-frame="19137:7446">
      <CardBody className="flex flex-col gap-3.5">
        <Cabecera item={item} chip="Reto del club" accion="ha lanzado un reto nuevo" />

        <div className="flex flex-col gap-1">
          {/* 21 px en el nodo (`19137:7467`). */}
          <Text as="h3" size="lg" weight="bold" tone="strong" family="display">
            {reto.name}
          </Text>
          {/* El nodo escribe aquí una descripción larga; `TrainingChallenge` no tiene texto
              libre, así que se dice lo que SÍ se sabe: cuánto es la meta y cuándo acaba. */}
          <Text as="p" size="xs" tone="muted">
            La meta son {formatea(reto.goal)} {reto.unit}
            {dias === null ? '' : dias > 0 ? ` · quedan ${dias} días` : ' · termina hoy'}
          </Text>
        </div>

        {/* AVANCE (`19137:7469`) — sólo si participo: sin participar no hay «llevas». */}
        {reto.joined ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                Llevas {formatea(hecho)} {reto.unit}
              </span>
              <span className="text-xs text-[color:var(--color-text-muted)]">
                {pct} % · quedan {formatea(quedan)} {reto.unit}
              </span>
            </div>
            {/* 7 px de alto, los del nodo (`19137:7475`). */}
            <div
              className="h-[7px] w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Avance del reto ${reto.name}`}
            >
              <span
                className="block h-full rounded-full bg-[color:var(--color-primary)]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ) : null}

        {/* PIE (`19137:7476`). El nodo pone avatares de participantes y «vas 4º de 22»:
            no hay lista de quiénes participan ni puesto en la clasificación, así que se
            pinta el recuento, que sí llega. */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-[color:var(--color-text-muted)]">
            {/* «18 del club participan · vas 4º de 22» (`19137:7488`). El puesto no existia
                en el contrato y ahora si: `myRank`. Sin el, la tarjeta contaba cuanta gente
                hay pero no como voy, que es la mitad de para que sirve un reto. */}
            {reto.participantCount === 1
              ? '1 persona participa'
              : `${reto.participantCount.toLocaleString('es-ES')} personas participan`}
            {typeof reto.myRank === 'number'
              ? ` · vas ${reto.myRank}º de ${reto.participantCount}`
              : ''}
          </span>
          <span
            className="hidden h-px min-w-4 flex-1 bg-[color:var(--color-card-border)] sm:block"
            aria-hidden="true"
          />
          {/* AL RETO, no a la lista de retos. Los dos rotulos llevaban al mismo sitio
              —`/social-training/challenges`—, asi que «Ver clasificacion» cambiaba de
              nombre y no de destino: el puesto que acaba de leerse arriba no estaba en la
              pantalla a la que llevaba. La pagina del reto existe. */}
          <Link
            href={ROUTES.app.socialTraining.challenges
              .byChallenge()
              .replace('[challengeId]', reto.id)}
            data-event-id="social.community.challenge.open"
            className="inline-flex h-[25px] items-center rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            {reto.joined ? 'Ver clasificación' : 'Ver el reto'}
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── RUTA GUARDADA (`19137:7494`) ────────────────────────────────────────────

export function RutaGuardadaCard({ item }: { item: FeedItem }) {
  const ruta = item.route;
  if (!ruta) return null;

  const km = (ruta.distanceM / 1000).toFixed(ruta.distanceM % 1000 === 0 ? 0 : 1).replace('.', ',');
  const chips = [
    `${km} km`,
    `${miles(Math.round(ruta.elevationGainM))} m+`,
    ruta.surface ? (SUPERFICIE[ruta.surface] ?? ruta.surface) : null,
  ].filter(Boolean) as string[];

  return (
    <Card data-component-id="CMP-FEED-Ruta" data-figma-frame="19137:7494">
      <CardBody className="flex flex-col gap-3.5">
        <Cabecera item={item} accion="ha guardado una ruta" />

        {/* EL CUERPO: miniatura + datos. En el nodo la miniatura mide 212x132; sin
            `thumbnailUrl` no se pinta un rectángulo gris de 212 px que no dice nada — se
            pinta el pictograma del deporte, que sí informa de qué clase de ruta es. */}
        <div className="flex flex-col gap-3.5 sm:flex-row">
          <div className="flex h-[132px] w-full shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] sm:w-[212px]">
            {ruta.thumbnailUrl ? (
              // biome-ignore lint/nursery/noImgElement: la miniatura llega por URL del
              // contrato y no pasa por el optimizador de Next, que exige dominios declarados.
              <img
                src={ruta.thumbnailUrl}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            ) : (
              <SportTile
                sport={ruta.sport}
                size={44}
                forma="circulo"
                label={sportLabelForCode(ruta.sport) ?? ruta.sport}
              />
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase leading-none tracking-wide text-[color:var(--color-label)]">
              Ruta guardada
            </span>
            {/* 20 px en el nodo (`19137:7511`). */}
            <Text as="h3" size="lg" weight="bold" tone="strong" family="display">
              {ruta.name}
            </Text>
            <div className="flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span
                  key={c}
                  className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-muted)]"
                >
                  {c}
                </span>
              ))}
            </div>

            {/* Las tres acciones del nodo (`19137:7522`). */}
            <div className="mt-auto flex flex-wrap gap-2 pt-1">
              <Link
                href={ROUTES.app.socialTraining.routes()}
                data-event-id="feed.item.open"
                className="inline-flex h-[25px] items-center rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-3 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
              >
                Ver ruta
              </Link>
              {/* «PLANIFICAR SALIDA» (`19137:7528`). Lleva al planificador Y LE PASA LA RUTA
                  en la query. Decia el comentario que llevaba «la ruta elegida» y no llevaba
                  nada: el enlace iba a `/season/programming` a secas, asi que quien pulsaba
                  aterrizaba en su semana en blanco sin rastro de la ruta que estaba mirando.
                  Ahora el id viaja; el planificador todavia NO lo lee, y hasta que lo lea
                  esto abre el planificador, no crea la salida. Se dice aqui en vez de
                  prometerlo en el rotulo. */}
              <Link
                href={`${ROUTES.app.season.programming()}?ruta=${encodeURIComponent(ruta.id)}`}
                data-event-id="social.routes.plan"
                className="inline-flex h-[25px] items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 text-2xs font-bold text-[color:var(--color-on-primary)]"
              >
                Planificar salida
              </Link>
              {ruta.savedByMe ? (
                <span className="inline-flex h-[25px] items-center gap-1 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3 text-2xs font-bold text-[color:var(--color-on-primary)]">
                  <Icon name="check" size={12} />
                  Ya la tienes guardada
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

/** `road` | `trail` | `mixed` → lo que se lee en la pastilla. */
const SUPERFICIE: Record<string, string> = {
  road: 'Asfalto',
  trail: 'Montaña',
  mixed: 'Mixta',
};

/** Días que faltan, o `null` si la fecha no se entiende. */
function diasHasta(iso: string, ahora: Date = new Date()): number | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.ceil((t - ahora.getTime()) / 86_400_000));
}

/**
 * Miles con punto SIEMPRE, que es como lo escribe el nodo («1.980 m+»).
 *
 * `toLocaleString('es-ES')` NO agrupa los números de cuatro cifras —1980 sale «1980»— y
 * para una cifra de desnivel eso se lee peor. Se agrupa a mano en vez de pelearse con el
 * formateador. Medido: la sonda contra el nodo cazó exactamente esta diferencia.
 */
function miles(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Sin decimales cuando no hacen falta: «356» y no «356,0». */
function formatea(n: number): string {
  return Number.isInteger(n)
    ? n.toLocaleString('es-ES')
    : n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}
