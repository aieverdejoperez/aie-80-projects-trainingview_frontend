'use client';

// figma-frame: /feed
//
// El muro — Figma S1 (19135:7401).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE HA CONSTRUIDO Y QUÉ SE HA DEJADO FUERA A PROPÓSITO
//
// El S1 tiene cabecera, pestañas, «Momentos de hoy», la columna de publicaciones y una
// columna derecha con cuatro bloques. Aquí está la columna de publicaciones entera y la
// cabecera. Lo demás NO está, y no por falta de tiempo:
//
//   · Pestañas «Siguiendo / Mi club / Descubrir» — el endpoint es `GET feed` sin ningún
//     parámetro de filtro (FeedEndpoints.cs:18). Tres pestañas que devuelven las tres lo
//     mismo son tres mentiras, no una navegación.
//   · «Momentos de hoy» (historias de 12 h) — no existe ni la tabla.
//   · Sugerencias, «Tu semana en social», retos activos y próxima quedada — ninguno de
//     los cuatro tiene de dónde leerse. Inventarlos es justo lo que ya pasa en §2.3 de
//     la espec: ocho personas falsas que nadie vio porque la pantalla no se veía.
//
// Cuando el backend tenga esos datos, cada bloque entra con su tarjeta y su vacío. El
// hueco declarado es información; el relleno inventado, no.
//
// ─────────────────────────────────────────────────────────────────────────────
// LOS DOS ESTADOS QUE EL FIGMA SEPARA (5m)
//
// El cuarto estado vacío del Figma dice, literalmente: «No se pudo cargar lo social ·
// Las reacciones y la clasificación no han cargado. El resto de la actividad se ve con
// normalidad». O sea: distingue «lo social falló» de «la pantalla falló».
//
// Aquí el muro ENTERO es lo social, así que el fallo de la lista sí ocupa la pantalla —
// pero se escribe como una avería temporal con salida (reintentar), no como un error
// terminal. El fallo parcial (comentarios de una publicación) vive dentro de su panel y
// no sube hasta aquí.

import { Icon } from '@/components/ui/icon';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Text, WidgetVacio } from '@/shared/ui';
import type { FeedViewProps } from './feed-view-props';

export function FeedView({
  items,
  loading,
  error,
  pendingLikeId,
  onRetry,
  renderItem,
}: FeedViewProps) {
  return (
    <div data-page-id="PAGE-R009-feed" data-figma-frame="R009" className="flex flex-col gap-5">
      <Cabecera total={items.length} cargando={loading} />

      {loading ? (
        <FeedSkeleton />
      ) : error ? (
        <Averia onRetry={onRetry} />
      ) : items.length === 0 ? (
        <Vacio />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>{renderItem(item, pendingLikeId === item.id)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Cabecera ─────────────────────────────────────────────────────────────────

function Cabecera({ total, cargando }: { total: number; cargando: boolean }) {
  // El Figma pone «Sigues a 128 personas · 14 actividades nuevas hoy». Ninguno de los dos
  // números existe: el contrato no trae ni el número de seguidos ni cuáles son de hoy.
  // Se dice lo único que sí es cierto —cuántas publicaciones hay cargadas— y mientras
  // carga no se dice nada, en vez de anunciar un cero que va a cambiar en un segundo.
  const subtitulo = cargando
    ? 'Cargando lo último de la gente a la que sigues…'
    : total === 0
      ? 'Lo que publique la gente a la que sigues aparecerá aquí.'
      : `${total} ${total === 1 ? 'publicación' : 'publicaciones'} de la gente a la que sigues.`;

  return (
    <header className="flex flex-col gap-1">
      <Text
        as="h1"
        size="2xl"
        weight="bold"
        tone="strong"
        family="display"
        className="tracking-tight"
      >
        Tu muro
      </Text>
      <Text as="p" size="sm" tone="muted">
        {subtitulo}
      </Text>
    </header>
  );
}

// ── Estados ──────────────────────────────────────────────────────────────────

function Vacio() {
  // Misma anatomía que los cuatro vacíos del Figma (5m) y que los del panel de inicio:
  // tesela + qué es + qué hacer + una acción que lleva al sitio donde se arregla.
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
