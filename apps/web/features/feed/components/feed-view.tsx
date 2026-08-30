'use client';

// El muro — Figma S1 (`19135:7401`).
//
// ─────────────────────────────────────────────────────────────────────────────
// EL ORDEN DE LA PANTALLA, QUE ERA EL FALLO MÁS GORDO
//
// El Figma abre con la cabecera —«Tu muro», el resumen y las tres pestañas— y sigue con
// la tira de quién se ha movido hoy. El compositor no está en el S1: es otra pantalla
// (S2, `19140:7458`).
//
// Aquí el compositor estaba montado ARRIBA DEL TODO, encima del título, con un aviso de
// tres líneas debajo. Medido sobre la pantalla real: el primer tercio de la página era
// una caja de texto vacía y una explicación, y el título aparecía por debajo de todo
// eso. Entrabas al muro y lo primero que veías no era el muro.
//
// Ahora el orden es el del Figma: cabecera → momentos → compositor → publicaciones →
// pie. El compositor se queda —escribir es la acción que esta pantalla existe para
// permitir— pero deja de ser lo primero.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE SIGUE SIN ESTAR, Y POR QUÉ
//
// La cabecera del Figma lleva además dos botones redondos: buscar y notificaciones. Los
// dos YA existen en la barra superior de la aplicación, en todas las pantallas.
// Repetirlos aquí duplica dos controles que ya tienen su sitio.

import type { ReactNode } from 'react';

import { Icon } from '@/components/ui/icon';
import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Text, WidgetVacio } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import type { FeedViewProps } from './feed-view-props';
import { autoresDeHoy } from './momentos-de-hoy';

export function FeedView({
  items,
  loading,
  error,
  pendingLikeId,
  onRetry,
  renderItem,
  momentos,
  compositor,

  followingCount,
}: FeedViewProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  const hayLista = !loading && !error && items.length > 0;

  return (
    <div
      data-page-id="PAGE-R009-feed"
      data-figma-frame="19135:7401"
      className="flex flex-col gap-4"
    >
      <Cabecera items={items} cargando={loading} followingCount={followingCount} />

      {momentos}
      {compositor}

      {loading ? (
        <FeedSkeleton />
      ) : error ? (
        <Averia onRetry={onRetry} />
      ) : items.length === 0 ? (
        <Vacio />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            // El ancla la usa la tira de momentos para saltar a la publicación de esa
            // persona; sin `id` aquí, pulsar una cara no lleva a ninguna parte.
            <li key={item.id} id={`publicacion-${item.id}`} className="scroll-mt-24">
              {renderItem(item, pendingLikeId === item.id)}
            </li>
          ))}
        </ul>
      )}

      {/* EL PIE DEL FIGMA. Cierra la lista en vez de dejarla colgando: sin él, quien llega
          abajo no sabe si se ha acabado o si falta por cargar. NO lleva el enlace a
          «publicaciones anteriores» del Figma porque la paginación por cursor del
          contrato no está cableada a ningún control: sería un «ver más» que no carga. */}
      {hayLista ? (
        <p className="py-1 text-center text-xs font-semibold text-[color:var(--color-text-muted)]">
          {t.muro_pie}
        </p>
      ) : null}
    </div>
  );
}

function Cabecera({
  items,
  cargando,
  followingCount,
}: {
  items: FeedViewProps['items'];
  cargando: boolean;
  followingCount?: number | null;
}) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);

  const total = items.length;
  // Se reutiliza `autoresDeHoy` a propósito: si el criterio de «hoy» cambia, cambia en los
  // dos sitios a la vez. Dos definiciones de «hoy» en la misma pantalla es cómo se acaba
  // diciendo «3 de hoy» encima de una tira con cinco caras.
  const deHoy = autoresDeHoy(items).length;

  const partes: string[] = [];
  // «SIGUES A N PERSONAS», lo primero del subtítulo en el nodo. Aquí se dijo que no se
  // podía escribir «porque no hay endpoint de seguidos», y es verdad que no lo hay como
  // endpoint propio — pero quien compone el muro sabe de quién lo compone, así que el
  // RECUENTO viaja en la respuesta del muro. La lista de personas sigue sin poder
  // pintarse; el número sí, y es la mitad de la frase.
  if (typeof followingCount === 'number' && followingCount > 0) {
    partes.push(
      followingCount === 1
        ? 'Sigues a 1 persona'
        : `Sigues a ${followingCount.toLocaleString('es-ES')} personas`,
    );
  }
  if (total > 0) {
    partes.push(
      total === 1 ? t.muro_resumen_una : t.muro_resumen_varias.replace('{n}', String(total)),
    );
    if (deHoy > 0) partes.push(t.muro_resumen_de_hoy.replace('{n}', String(deHoy)));
  }

  const subtitulo = cargando
    ? t.muro_resumen_cargando
    : total === 0
      ? t.muro_resumen_vacio
      : partes.join(' · ');

  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Text
          as="h1"
          size="2xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          {t.muro_titulo}
        </Text>
        <Text as="p" size="xs" tone="muted">
          {subtitulo}
        </Text>
      </div>

      {/* LAS TRES PESTAÑAS DEL S1. Las tres llevan a rutas que YA EXISTEN — no hay ninguna
          pantalla inventada detrás. */}
      <nav
        aria-label={t.muro_nav_etiqueta}
        className="flex shrink-0 items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-[3px]"
      >
        <PestanaMuro href={ROUTES.app.socialTraining()} activa>
          {t.muro_pestana_siguiendo}
        </PestanaMuro>
        <PestanaMuro href={ROUTES.app.socialTraining.groups()}>{t.muro_pestana_club}</PestanaMuro>
        <PestanaMuro href={ROUTES.app.socialTraining.discover()}>
          {t.muro_pestana_descubrir}
        </PestanaMuro>
      </nav>

      {/* LA LUPA Y LA CAMPANA (`19135:7414` y `19135:7419`), que faltaban.
			    Dos botones redondos de 36 px sobre el gris de relleno, a la derecha del
			    segmentado. La campana lleva su punto lima de 8 px con aro del color del
			    fondo (`19135:7424`) cuando hay algo sin leer.
			    Ninguno de los dos inventa pantalla: la lupa lleva a «Descubrir», que es la
			    busqueda de social, y la campana al centro de notificaciones que ya existe. */}
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href={ROUTES.app.socialTraining.discover()}
          aria-label={t.buscar_etiqueta}
          data-event-id="social.wall.tab"
          className="flex size-9 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          <Icon name="search" size={16} />
        </Link>
        {/* LA CAMPANA DEL NODO (`19135:7419`) NO SE PINTA AQUI, Y ES UNA DECISION.
				    El nodo la lleva porque es un marco suelto, sin la barra de la aplicacion.
				    Aqui la barra superior ya tiene su campana con su punto de aviso, tres
				    centimetros mas arriba y en la misma vertical: dos campanas en la misma
				    pantalla no es el diseño, es un duplicado. Si hace falta, es una linea. */}
      </div>
    </header>
  );
}

/**
 * Una pestaña del muro.
 *
 * La activa va en lima PÁLIDO con borde lima y tinta oliva —la forma exacta del S1, y
 * nunca verde sobre verde— y se marca con `aria-current`, que es lo que un lector de
 * pantalla usa para decir «estás aquí»; el color solo no lo dice.
 */
function PestanaMuro({
  href,
  activa = false,
  children,
}: {
  href: string;
  activa?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={activa ? 'page' : undefined}
      data-event-id="social.wall.tab"
      className={cn(
        'rounded-[var(--radius-pill)] px-3.5 py-1.5 text-xs font-semibold transition-colors',
        activa
          ? 'border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]'
          : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-inset)] hover:text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </Link>
  );
}

function Vacio() {
  return (
    <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
      <WidgetVacio
        icono="users"
        titulo="Tu muro todavía está en silencio"
        instruccion="Aquí verás los entrenos, los logros y las rutas de la gente a la que sigues. Empieza por unirte a un grupo: es la vía más rápida para encontrar a alguien que entrene como tú."
        accion="Buscar grupos"
        href={ROUTES.app.socialTraining.groups()}
        accionSecundaria="Ver retos"
        hrefSecundario={ROUTES.app.socialTraining.challenges()}
      />
    </div>
  );
}

function Averia({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-10 text-center">
      <span
        className="flex size-11 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]"
        aria-hidden="true"
      >
        <Icon name="alert-triangle" size={20} />
      </span>
      <div className="flex max-w-[38ch] flex-col gap-1">
        <Text as="p" size="sm" weight="bold" tone="strong" family="display">
          El muro no ha cargado
        </Text>
        <Text as="p" size="xs" tone="muted" className="leading-relaxed">
          No hemos podido traer las publicaciones. No se ha perdido nada: vuelve a intentarlo y
          seguirán donde estaban.
        </Text>
      </div>
      <Button variant="ghost" size="sm" eventId="feed.item.like" onClick={onRetry}>
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-on-primary)]">
          Reintentar
        </span>
      </Button>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <ul className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[168px] animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </ul>
  );
}
