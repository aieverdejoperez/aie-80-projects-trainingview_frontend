'use client';

// Perfil público — Figma S4 (`19146:7559`).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ HABÍA, Y POR QUÉ SE REHACE
//
// Una tarjeta blanca con avatar, nombre, tres cifras y una segunda tarjeta de logros. Dos
// fallos VISIBLES en pantalla, medidos antes de tocar nada:
//
//   · Los distintivos pintaban `{badge.icon}` dentro de un `<span>`, y `icon` es un NOMBRE
//     (`"rocket"`, `"trophy"`): en pantalla salía escrita la palabra «rocket».
//   · Los deportes salían como `CYCLING` y `RUNNING`, el `code` crudo del catálogo, en una
//     aplicación en español. Mismo fallo que tenía el muro con «running · 5 jun».
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE PINTA Y DE DÓNDE SALE
//
// Todo lo de abajo viene de `PublicProfileSchema`, que es un contrato real:
//   · Portada con el chip de ciudad+país ← `city` + `country`.
//   · Avatar con color estable, nombre, `@handle`, biografía.
//   · Deportes con su baldosa y su NOMBRE traducido ← `primary_sports` + catálogo.
//   · Tres cifras ← `followers_count`, `following_count`, `workouts_count`.
//   · Seguir / Siguiendo ← `is_following`, con su endpoint.
//   · Insignias destacadas ← `badges`, con icono de la librería.
//   · Qué se ve de este perfil ← `visibility`.
//   · Rejilla de publicaciones ← `GET users/by-handle/{handle}/posts` (contrato nuevo).
//
// LO QUE EL FIGMA TIENE Y AQUÍ NO ESTÁ, con su motivo:
//   · «TOP 5% DEL CIRCUITO», «Te sigue», «Rodasteis juntos 6 veces», el club, con quién
//     entrena, «Ciclismo 72% · Running 21%», «412 km este mes» y «3 retos ganados» — NINGUNO
//     está en el contrato. Son ocho datos distintos, no un olvido.
//   · «COINCIDÍS EN» y «CLUBES Y GRUPOS» — necesitan el grafo social de OTRA persona
//     (amigos en común, rutas en común, sus clubes) y no existe nada de eso.
//   · Las pestañas Fotos, Rutas, Retos y Clubes — cuatro pestañas que devolverían las
//     cuatro lo mismo son cuatro mentiras, no una navegación. Quedan las dos que tienen
//     datos detrás.
//   · «Invitar a rodar» y el menú «···» — sin endpoint y sin acciones.

import { useState } from 'react';

import { Icon } from '@/components/ui/icon';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Button, Card, CardBody, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import type { PublicProfile, PublicProfilePost } from '../api/contracts/public-profile.contract';
import type { PublicProfileViewProps } from './public-profile-view-props';

/** Tono estable a partir de una semilla. Mismo handle ⇒ mismo color, aquí y en el muro. */
function tonoDe(semilla: string): number {
  let hash = 0;
  for (const ch of semilla) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

function colorDePerfil(semilla: string): string {
  return `oklch(0.58 0.16 ${tonoDe(semilla)})`;
}

/**
 * Degradado de UN SOLO TONO, que se aclara.
 *
 * La primera versión sacaba los dos extremos de dos semillas distintas y salían pares sin
 * ninguna relación —azul a naranja, rojo a naranja, rosa a azul—: seis baldosas y ninguna
 * parecía del mismo sistema. En el S4 cada baldosa es un tono que se aclara (verde azulado
 * a verde azulado pálido, naranja a naranja pálido), y por eso se leen como una rejilla.
 *
 * `oklch` con el mismo `h` garantiza que los dos extremos son el MISMO color a dos
 * claridades, cosa que en hex hay que acertar a ojo.
 */
function degradadoDe(semilla: string): string {
  const h = tonoDe(semilla);
  return `linear-gradient(145deg, oklch(0.5 0.15 ${h}) 0%, oklch(0.72 0.11 ${h}) 71%)`;
}

export function PublicProfileView({
  profile,
  loading,
  error,
  pendingFollow,
  onToggleFollow,
  posts,
  postsTotal,
  postsLoading,
  postsError,
}: PublicProfileViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).public_profile;
  const [tab, setTab] = useState<'posts' | 'badges'>('posts');

  if (loading) return <Esqueleto />;
  if (error || !profile) {
    return (
      <Card>
        <CardBody>
          <Text as="p" size="sm" tone="danger" weight="semibold">
            {t.load_error}
          </Text>
        </CardBody>
      </Card>
    );
  }

  const lugar = [profile.city, profile.country].filter(Boolean).join(', ');
  const iniciales = (profile.display_name || profile.handle)
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join('')
    .toUpperCase();

  const visibilidad =
    profile.visibility === 'public'
      ? t.visibility_public
      : profile.visibility === 'followers'
        ? t.visibility_followers
        : t.visibility_private;

  return (
    <div
      data-page-id="PAGE-R021-public-profile"
      data-figma-frame="19146:7559"
      className="flex w-full flex-col gap-3.5"
    >
      {/* ── Cabecera con portada ──────────────────────────────────────────── */}
      <Card className="overflow-hidden border-none p-0 ring-1 ring-[color:var(--color-card-border)]">
        {/* LA PORTADA ES UN DEGRADADO DERIVADO DEL HANDLE, no una imagen.
				    El contrato no tiene foto de portada, y una imagen genérica igual para
				    todos los perfiles no distingue a nadie: el degradado sí, porque sale de
				    la misma semilla que el avatar. */}
        <div
          data-component-id="CMP-S4-Portada"
          className="flex h-[112px] items-start justify-end px-3.5 py-3"
          style={{
            // La portada SÍ mueve el tono, como el S4 (azul a morado): es una banda
            // grande y un solo tono plano se lee como un bloque de color.
            backgroundImage: `linear-gradient(174deg, oklch(0.5 0.16 ${tonoDe(profile.handle)}) 0%, oklch(0.46 0.19 ${(tonoDe(profile.handle) + 40) % 360}) 71%)`,
          }}
        >
          {lugar && (
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-white/25 px-2.5 py-1 text-2xs font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
              {lugar}
            </span>
          )}
        </div>

        <CardBody className="gap-3 px-4 py-3.5">
          <div className="flex flex-wrap items-start gap-3">
            {profile.avatar_url ? (
              // biome-ignore lint/a11y/useAltText: decorativo, el nombre va al lado
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt=""
                className="-mt-10 size-[74px] shrink-0 rounded-full border-[3px] border-[color:var(--color-surface)] object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="-mt-10 flex size-[74px] shrink-0 items-center justify-center rounded-full border-[3px] border-[color:var(--color-surface)] text-3xl font-bold text-white"
                style={{ background: colorDePerfil(profile.handle) }}
              >
                {iniciales}
              </span>
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Text
                as="h1"
                size="2xl"
                weight="bold"
                tone="strong"
                family="display"
                className="tracking-tight"
              >
                {profile.display_name || profile.handle}
              </Text>

              <Text as="p" size="xs" tone="muted">
                @{profile.handle}
                {profile.joined_at
                  ? ` · ${t.joined.replace(
                      '{date}',
                      new Intl.DateTimeFormat('es-ES', {
                        month: 'long',
                        year: 'numeric',
                      }).format(new Date(profile.joined_at)),
                    )}`
                  : ''}
              </Text>

              {profile.bio && (
                <Text as="p" size="sm" tone="muted" className="leading-relaxed">
                  {profile.bio}
                </Text>
              )}

              {profile.primary_sports.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.primary_sports.map((sport) => (
                    <SportTile
                      key={sport}
                      sport={sport}
                      size={26}
                      label={sportLabelForCode(sport) ?? sport}
                    />
                  ))}
                  {/* EL NOMBRE TRADUCIDO, no el `code`. Salía «CYCLING · RUNNING». */}
                  <Text as="span" size="xs" tone="muted" truncate>
                    {profile.primary_sports.map((s) => sportLabelForCode(s) ?? s).join(' · ')}
                  </Text>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              {!profile.is_self && (
                <Button
                  eventId="profile.public.follow"
                  eventProps={{
                    action: profile.is_following ? 'unfollow' : 'follow',
                  }}
                  variant="ghost"
                  size="sm"
                  loading={pendingFollow}
                  aria-pressed={profile.is_following}
                  onClick={onToggleFollow}
                  className={cn(
                    'rounded-[var(--radius-pill)] font-semibold',
                    // Siguiendo = tinta oscura maciza (es un estado, no una
                    // invitación). Seguir = lima, que es la llamada a la acción.
                    // Nunca verde sobre verde.
                    profile.is_following
                      ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                      : 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]',
                  )}
                >
                  {profile.is_following ? t.following : t.follow}
                </Button>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Cifra valor={profile.followers_count} rotulo={t.stat_followers} />
                <Cifra valor={profile.following_count} rotulo={t.stat_following} />
                <Cifra valor={profile.workouts_count} rotulo={t.stat_workouts} />
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* ── Pestañas ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          role="tablist"
          aria-label={t.posts_title}
          className="flex items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-1"
        >
          <Pestana activa={tab === 'posts'} onClick={() => setTab('posts')}>
            {t.tab_posts}
          </Pestana>
          <Pestana activa={tab === 'badges'} onClick={() => setTab('badges')}>
            {t.tab_badges}
          </Pestana>
        </div>
        <span className="flex-1" aria-hidden="true" />
        <Text as="p" size="xs" tone="muted">
          {visibilidad}
        </Text>
      </div>

      {/* ── Contenido de la pestaña ───────────────────────────────────────── */}
      {tab === 'posts' ? (
        <Publicaciones
          posts={posts}
          total={postsTotal}
          loading={postsLoading}
          error={postsError}
          t={t}
        />
      ) : (
        <Insignias badges={profile.badges} t={t} />
      )}
    </div>
  );
}

// ── Piezas ───────────────────────────────────────────────────────────────────

/** Una de las cajas de cifra de la cabecera del S4. */
function Cifra({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <span className="flex flex-col items-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] px-2.5 py-1.5">
      <span className="font-display text-[15px] font-bold leading-none text-[color:var(--color-text-strong)]">
        {valor.toLocaleString('es-ES')}
      </span>
      <span className="mt-0.5 text-2xs font-semibold text-[color:var(--color-label)]">
        {rotulo}
      </span>
    </span>
  );
}

function Pestana({
  activa,
  onClick,
  children,
}: {
  activa: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={activa}
      onClick={onClick}
      data-event-id="profile.public.tab"
      className={cn(
        'rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold transition-colors',
        activa
          ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </button>
  );
}

/** El trozo del diccionario que usan las piezas de abajo. */
type Dict = (typeof ACCOUNT_DICTIONARIES)['es']['public_profile'];

function Publicaciones({
  posts,
  total,
  loading,
  error,
  t,
}: {
  posts: PublicProfilePost[];
  total: number;
  loading: boolean;
  error: boolean;
  t: Dict;
}) {
  if (loading) {
    return (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li
            key={i}
            className="h-[156px] animate-pulse rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)]"
          />
        ))}
      </ul>
    );
  }

  if (error) {
    return (
      <Card>
        <CardBody>
          <Text as="p" size="sm" tone="danger" weight="semibold">
            {t.posts_error}
          </Text>
        </CardBody>
      </Card>
    );
  }

  if (posts.length === 0) {
    return (
      <Card>
        <CardBody>
          <Text as="p" size="sm" tone="muted">
            {t.posts_empty}
          </Text>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id}>
            <Baldosa post={post} t={t} />
          </li>
        ))}
      </ul>

      {/* CUÁNTAS QUEDAN, no un «ver más» a secas. El contrato manda `total`, así que se
			    puede decir si esto son 6 de 87 o son todas — y si son todas, no se ofrece
			    un enlace que no llevaría a ninguna parte. */}
      {total > posts.length && (
        <p className="py-1 text-center text-xs font-semibold text-[color:var(--color-olive)]">
          {t.posts_more} ({posts.length} / {total})
        </p>
      )}
    </div>
  );
}

/** Una baldosa de la rejilla del S4: color del deporte, distintivo, ánimos y métricas. */
function Baldosa({ post, t }: { post: PublicProfilePost; t: Dict }) {
  const distintivo =
    post.highlight === 'personal_record'
      ? t.highlight_personal_record
      : post.highlight === 'new_sport'
        ? t.highlight_new_sport
        : post.highlight === 'group'
          ? t.highlight_group
          : null;

  const metricas = [
    post.distance_m !== null ? `${(post.distance_m / 1000).toFixed(1).replace('.', ',')} km` : null,
    post.elevation_m !== null && post.elevation_m > 0
      ? `${post.elevation_m.toLocaleString('es-ES')} m+`
      : null,
    post.duration_min !== null ? reloj(post.duration_min) : null,
  ].filter(Boolean);

  return (
    <article
      data-component-id="CMP-S4-Publicacion"
      className="flex h-[156px] flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] p-2.5"
      style={{
        // El color sale del DEPORTE, no de una paleta decorativa: así una salida en
        // bici y una a pie se distinguen de un vistazo en la rejilla, que es para lo
        // que se mira. El degradado aclara el MISMO tono, no mete un segundo color.
        backgroundImage: degradadoDe(post.sport),
      }}
    >
      <div className="flex items-center gap-1.5">
        {distintivo && (
          <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-on-primary)]">
            {distintivo}
          </span>
        )}
        <span className="flex-1" aria-hidden="true" />
        <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-black/30 px-2 py-0.5 text-2xs font-semibold text-white">
          <Icon name="flame" size={11} />
          {post.like_count}
        </span>
      </div>

      <div className="flex flex-col gap-0.5 text-white">
        <span className="text-xs font-bold leading-snug">{post.title}</span>
        <span className="text-2xs font-medium opacity-85">
          {[sportLabelForCode(post.sport) ?? post.sport, ...metricas].join(' · ')}
        </span>
      </div>
    </article>
  );
}

/** 213 min → «3:33». */
function reloj(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}

function Insignias({
  badges,
  t,
}: {
  badges: PublicProfile['badges'];
  t: Dict;
}) {
  if (badges.length === 0) {
    return (
      <Card>
        <CardBody>
          <Text as="p" size="sm" tone="muted">
            {t.posts_empty}
          </Text>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card className="border-none ring-1 ring-[color:var(--color-card-border)]">
      <CardBody className="gap-2.5 px-3.5 py-3">
        <div className="flex items-center gap-2">
          <Text
            as="h2"
            size="xs"
            weight="semibold"
            className="flex-1 uppercase tracking-wide text-[color:var(--color-label)]"
          >
            {t.badges_title}
          </Text>
          <Text as="span" size="xs" weight="semibold" className="text-[color:var(--color-olive)]">
            {t.badges_more.replace('{n}', String(badges.length))}
          </Text>
        </div>

        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {badges.map((badge) => (
            <li
              key={badge.code}
              className="flex flex-col items-center gap-1.5 rounded-[var(--radius-lg)] border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2 py-3"
            >
              {/* EL ICONO ES UN SVG DE LA LIBRERÍA, no la palabra.
							    Aquí ponía `<span>{badge.icon}</span>` y `icon` es un NOMBRE
							    (`"rocket"`, `"trophy"`): en pantalla salía escrito «rocket». */}
              <span className="text-[color:var(--color-olive)]" aria-hidden="true">
                <Icon name={badge.icon} size={24} />
              </span>
              <span className="text-center text-2xs font-semibold leading-snug text-[color:var(--color-on-primary)]">
                {badge.label}
              </span>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}

function Esqueleto() {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden="true">
      <div className="h-[230px] animate-pulse rounded-[var(--radius-xl)] bg-[color:var(--color-surface-inset)]" />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li
            key={i}
            className="h-[156px] animate-pulse rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)]"
          />
        ))}
      </ul>
    </div>
  );
}
