'use client';

// 5d · Compartir actividad (modal) — Figma `19078:7336`.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ TRAE EL NODO, Y QUÉ SE PUEDE CUMPLIR HOY
//
// El nodo dibuja seis bloques. Se construyen los que se pueden cumplir de verdad y se DICE
// —en la propia pantalla, no en un comentario que nadie lee— lo que todavía no. Un modal
// con conmutadores que no conmutan nada sería peor que el botón suelto que había antes.
//
//   1. Cabecera: título + de qué actividad es + cerrar ......... SÍ, con dato del muro
//   2. QUIÉN PUEDE VERLA: cuatro opciones .................... A MEDIAS, ver abajo
//   3. ENVIAR A: cinco personas + buscar ..................... NO
//   4. Enlace + «Copiar enlace» .............................. SÍ, sin servidor
//   5. Instagram / WhatsApp / Descargar ...................... WhatsApp y sistema SÍ
//   6. Cuatro conmutadores del recorrido ..................... NO
//
// ─────────────────────────────────────────────────────────────────────────────
// EL BLOQUE DE VISIBILIDAD, MEDIDO
//
// El plan del proyecto lo daba por imposible entero. No lo es: `PUT
// /activity/{activityId}/visibility` EXISTE en el backend
// (`TrainingPlanningVisibilityEndpoints.cs:120`). Pero acepta `is_public: true | false |
// null` — TRES estados, no los cuatro del Figma:
//
//   · «Pública»              → `true`   ✔ existe
//   · «Privada»              → `false`  ✔ existe
//   · «Solo mis seguidores»  → no hay concepto de seguidores en ningún endpoint
//   · «Solo mi entrenador»   → no hay visibilidad por entrenador
//
// Y falta la otra mitad: una publicación del muro NO trae `activityId` —`FeedItem` tiene
// `id`, `author`, `kind`, `text` y `activitySummary`, y ninguno es el id de la actividad—,
// así que desde aquí no hay a qué actividad apuntar. Las dos cosas se enseñan dichas, no
// escondidas: el bloque aparece explicando por qué está apagado, que es información, en vez
// de cuatro botones que no guardan nada.

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { sportLabelForCode } from '@/shared/sports-catalog';
import { Button, Text } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import { useEffect, useRef, useState } from 'react';
import type { FeedItem } from '../api/contracts/feed.contract';

/** Las cuatro del nodo (`19078:7348`), con lo que hoy se puede cumplir de cada una. */
const VISIBILIDADES = [
  {
    clave: 'publica',
    titulo: 'Pública',
    detalle: 'Aparece en clasificaciones y en el muro del club',
    icono: 'globe' as const,
    existe: true,
  },
  {
    clave: 'seguidores',
    titulo: 'Solo mis seguidores',
    // El nodo escribe «28 personas que te siguen». No hay endpoint de seguidores en
    // ninguna parte, así que ni la opción ni su cifra se pueden sostener.
    detalle: 'Todavía no: no hay lista de seguidores en el producto',
    icono: 'users' as const,
    existe: false,
  },
  {
    clave: 'entrenador',
    titulo: 'Solo mi entrenador',
    detalle: 'Todavía no: la visibilidad no distingue al entrenador',
    icono: 'shield' as const,
    existe: false,
  },
  {
    clave: 'privada',
    titulo: 'Privada',
    detalle: 'Nadie más la verá, tampoco en clasificaciones',
    icono: 'shield' as const,
    existe: true,
  },
];

export interface ModalCompartirProps {
  item: FeedItem;
  onCerrar: () => void;
}

export function ModalCompartir({ item, onCerrar }: ModalCompartirProps) {
  const [copiado, setCopiado] = useState<'listo' | 'ok' | 'fallo'>('listo');
  const cajaRef = useRef<HTMLDivElement>(null);

  const url =
    typeof window === 'undefined'
      ? ''
      : `${window.location.origin}${window.location.pathname}#publicacion-${item.id}`;

  // ESC cierra, y el foco entra en el modal. Sin esto el diálogo se abre y el teclado se
  // queda fuera, que es la forma más habitual de que un modal sea inservible sin ratón.
  useEffect(() => {
    cajaRef.current?.focus();
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onCerrar]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado('ok');
      window.setTimeout(() => setCopiado('listo'), 2200);
    } catch {
      // El navegador puede negar el portapapeles sin permiso. Se dice: si no, el botón
      // parece que ha copiado y no ha copiado nada.
      setCopiado('fallo');
      window.setTimeout(() => setCopiado('listo'), 2600);
    }
  };

  const compartirSistema = async () => {
    try {
      await navigator.share?.({ title: item.author.name, text: item.text ?? undefined, url });
    } catch {
      // Cancelar el diálogo del sistema lanza igual que un fallo. Quien cancela ya sabe
      // que ha cancelado: no se anuncia nada.
    }
  };

  const resumen = item.activitySummary;
  // La fecha, LEGIBLE. `date` viene en ISO y aqui salia escrita en crudo
  // («running · 21,1 km · 2026-06-05»). El nodo pone «sáb 26 oct».
  const subtitulo = [
    resumen?.sport ? (sportLabelForCode(resumen.sport) ?? resumen.sport) : null,
    typeof resumen?.distanceM === 'number'
      ? `${(resumen.distanceM / 1000).toFixed(1).replace('.', ',')} km`
      : null,
    item.createdAtUtc ? hace(item.createdAtUtc) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    // biome-ignore lint/a11y/useSemanticElements: el resto de modales del proyecto
    // (cookie-banner, notif-panel) usan este mismo patrón; `<dialog>` + `showModal()`
    // cambia el manejo de foco y el bloqueo de scroll y no se migra uno solo.
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 px-4 py-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compartir-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCerrar();
      }}
    >
      <div
        ref={cajaRef}
        tabIndex={-1}
        data-component-id="CMP-S5D-Compartir"
        data-figma-frame="19078:7336"
        // 620 px es el ancho del modal en el nodo (`19078:7337`). En el móvil ocupa lo
        // que hay y se pega abajo, que es donde se alcanza con el pulgar.
        className="flex max-h-full w-full max-w-[620px] flex-col gap-5 overflow-y-auto rounded-[var(--radius-xl)] bg-[color:var(--color-surface)] p-[22px] shadow-xl outline-none"
      >
        {/* 1 · CABECERA (`19078:7338`) */}
        <div className="flex items-start gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Text
              as="h2"
              id="compartir-titulo"
              size="lg"
              weight="bold"
              tone="strong"
              family="display"
            >
              Compartir actividad
            </Text>
            {subtitulo ? (
              <Text as="p" size="xs" tone="muted">
                {subtitulo}
              </Text>
            ) : null}
          </div>
          <Button
            eventId="feed.item.share"
            eventProps={{ itemId: item.id, kind: 'cerrar' }}
            variant="ghost"
            size="sm"
            aria-label="Cerrar"
            onClick={onCerrar}
          >
            <Icon name="x" size={14} />
          </Button>
        </div>

        {/* 2 · QUIÉN PUEDE VERLA (`19078:7348`) */}
        <section className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
            Quién puede verla
          </span>
          <ul className="flex flex-col gap-1.5">
            {VISIBILIDADES.map((v) => (
              <li
                key={v.clave}
                // LAS QUE NO EXISTEN SE VEN DISTINTAS. Con las cuatro iguales, dos de
                // ellas prometen algo que el producto no sabe hacer; atenuadas se leen
                // como lo que son —lo que viene—, y su linea de debajo dice por que.
                className={cn(
                  'flex items-center gap-3 rounded-[var(--radius-lg)] border px-3 py-2.5',
                  v.existe
                    ? 'border-[color:var(--color-card-border)]'
                    : 'border-dashed border-[color:var(--color-border-soft)] opacity-60',
                )}
              >
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]"
                  aria-hidden="true"
                >
                  <Icon name={v.icono} size={16} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {v.titulo}
                  </span>
                  <span className="text-xs text-[color:var(--color-text-muted)]">{v.detalle}</span>
                </span>
              </li>
            ))}
          </ul>
          {/* SE DICE POR QUÉ NO SE PUEDE ELEGIR TODAVÍA, en la pantalla y no en un
					    comentario. El endpoint existe (`PUT activity/{id}/visibility`), pero una
					    publicación del muro no trae el id de la actividad, así que no hay a qué
					    apuntar. Es un campo que falta en el contrato, y decirlo aquí es lo que
					    hace que se arregle. */}
          <p className="rounded-[var(--radius-lg)] bg-[color:var(--color-surface-muted)] p-2.5 text-xs text-[color:var(--color-text-muted)]">
            Elegir quién la ve se guarda por actividad, y una publicación del muro todavía no dice
            de qué actividad viene. En cuanto lo diga, estas opciones se activan.
          </p>
        </section>

        {/* 4 · EL ENLACE (`19078:7427`) */}
        <section className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
            Enlace a la publicación
          </span>
          <div className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] px-3 py-2">
            <Icon name="link" size={15} className="shrink-0 text-[color:var(--color-label)]" />
            <span className="min-w-0 flex-1 truncate text-xs text-[color:var(--color-text-muted)]">
              {url}
            </span>
            <Button
              eventId="feed.item.share"
              eventProps={{ itemId: item.id, kind: 'copiar' }}
              variant="secondary"
              size="sm"
              onClick={copiar}
            >
              {copiado === 'ok' ? 'Copiado' : copiado === 'fallo' ? 'No se pudo' : 'Copiar enlace'}
            </Button>
          </div>
        </section>

        {/* 5 · A DÓNDE (`19078:7436`). El nodo pone Instagram, WhatsApp y Descargar.
				    «Imagen para Instagram» y «Descargar» necesitan generar una imagen de la
				    actividad, que no existe en ninguna parte del producto: no se pintan. */}
        <section className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-label)]">
            Compartir en
          </span>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${item.author.name}: ${url}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              data-event-id="feed.item.share"
              className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] px-4 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <Icon name="send" size={15} />
              WhatsApp
            </a>
            <Button
              eventId="feed.item.share"
              eventProps={{ itemId: item.id, kind: 'sistema' }}
              variant="secondary"
              size="sm"
              iconLeft={<Icon name="share" size={14} />}
              onClick={compartirSistema}
            >
              Más opciones
            </Button>
          </div>
        </section>

        {/* 6 · PIE (`19078:7478`) */}
        <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-card-border)] pt-4">
          <Button
            eventId="feed.item.share"
            eventProps={{ itemId: item.id, kind: 'cancelar' }}
            variant="ghost"
            size="sm"
            onClick={onCerrar}
          >
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}
