'use client';

// Tira de «Momentos de hoy» — Figma S1 (`19135:7401`, nodo `19135:7425`).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ DIBUJA EL FIGMA, Y QUÉ SE PUEDE CUMPLIR DE VERDAD
//
// El S1 pone bajo la cabecera una fila de caras con anillo de color y el rótulo
// «MOMENTOS DE HOY · DESAPARECEN EN 12 H». Es la mecánica de historias efímeras.
//
// **Nada de eso existe en el servidor**: no hay endpoint de momentos, ni de subirlos, ni
// de caducidad. Barrido hecho sobre `backend/src/Apps/AppApi/Endpoints/Social/`: hay
// `posts`, `feed`, `comments`, `reactions`, `challenges`, `events`, `groups` y `routes`.
// Momentos, no.
//
// Pintar caras con un anillo y el rótulo «desaparecen en 12 h» sería prometer una
// caducidad que nadie aplica: quien publicara creyendo que se borra solo, se equivocaría.
//
// LO QUE SÍ ES CIERTO Y SALE DEL MISMO SITIO: quién ha publicado HOY. Está en los items
// que el muro ya tiene cargados — no hay que pedir nada a nadie. Esa fila responde a la
// misma pregunta que la del Figma («¿quién se ha movido hoy?») y cada cara lleva a su
// publicación, que es lo que se espera al pulsarla.
//
// Por eso el rótulo dice «HOY EN TU MURO» y NO dice «desaparecen en 12 h». Cuando el
// servidor tenga momentos de verdad, esta tira se sustituye y el rótulo vuelve a ser el
// del Figma.

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Text } from '@/shared/ui';
import type { FeedItem } from '../api/contracts/feed.contract';
import { AvatarPersona } from './avatar-persona';

export interface AutorDeHoy {
  id: string;
  nombre: string;
  avatarUrl?: string | null;
  /** id de la publicación más reciente de esa persona hoy. */
  itemId: string;
  /** Cuántas ha publicado hoy. */
  cuantas: number;
}

/** ¿Cae `iso` en el mismo día NATURAL que `ahora`? */
function mismoDia(iso: string, ahora: Date): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  // Se comparan los tres campos LOCALES, no la fecha en ISO. Comparar
  // `iso.slice(0, 10)` mete el desfase UTC: a las 01:00 de Madrid en verano, una
  // publicación de hace diez minutos tiene fecha de AYER en UTC y desaparecería de la
  // tira justo cuando es más nueva.
  return (
    d.getFullYear() === ahora.getFullYear() &&
    d.getMonth() === ahora.getMonth() &&
    d.getDate() === ahora.getDate()
  );
}

/**
 * Quién ha publicado hoy, sin repetir persona y en orden de más reciente.
 *
 * Función aparte y pura porque es donde vive el único juicio de esta tira —qué cuenta
 * como «hoy»— y es lo que se prueba.
 */
export function autoresDeHoy(items: FeedItem[], ahora: Date = new Date()): AutorDeHoy[] {
  const porAutor = new Map<string, AutorDeHoy>();

  for (const item of items) {
    if (!mismoDia(item.createdAtUtc, ahora)) continue;

    const ya = porAutor.get(item.author.id);
    if (ya) {
      ya.cuantas += 1;
      continue;
    }
    porAutor.set(item.author.id, {
      id: item.author.id,
      nombre: item.author.name,
      avatarUrl: item.author.avatarUrl ?? null,
      itemId: item.id,
      cuantas: 1,
    });
  }

  return [...porAutor.values()];
}

export interface MomentosDeHoyProps {
  items: FeedItem[];
  /** Lleva el foco al compositor. «Tu momento» del Figma es publicar. */
  onPublicar: () => void;
}

export function MomentosDeHoy({ items, onPublicar }: MomentosDeHoyProps) {
  const gente = autoresDeHoy(items);

  // SIN NADIE HOY NO HAY TIRA. Una fila con sólo el botón «+» y seis huecos grises
  // ocuparía el mejor sitio de la pantalla para decir que no ha pasado nada.
  if (gente.length === 0) return null;

  return (
    <section
      data-component-id="CMP-S1-Momentos"
      data-figma-frame="19135:7425"
      aria-label="Quién ha publicado hoy"
      className="flex flex-col gap-[10px] rounded-[16px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] px-[14px] py-[12px] shadow-sm"
    >
      <div className="flex items-center gap-2">
        <Text
          as="h2"
          size="xs"
          weight="semibold"
          className="flex-1 uppercase tracking-wide text-[color:var(--color-label)]"
        >
          Momentos de hoy
        </Text>
        {/* «VER TODOS» ES LO QUE PONE EL NODO (`19135:7428`), no un recuento. Aqui habia
				    «4 personas», que es informacion pero no es lo que el diseño ofrece: el nodo
				    pone una salida a la lista completa. */}
        <Link
          href={ROUTES.app.socialTraining.discover()}
          data-event-id="social.wall.tab"
          className="text-2xs font-semibold text-[color:var(--color-olive)] underline-offset-2 hover:underline"
        >
          Ver todos
        </Link>
      </div>

      {/* La tira se desborda a lo ancho en cuanto hay ocho caras, así que rueda en
          horizontal en vez de encoger los avatares hasta que no se distinga la inicial. */}
      <ul className="-mx-1 flex items-start gap-3 overflow-x-auto px-1 pb-1">
        <li>
          <button
            type="button"
            onClick={onPublicar}
            data-event-id="feed.post.create"
            className="flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-[var(--radius-lg)] py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
          >
            <span className="rounded-full border-2 border-dashed border-[color:var(--color-border)] p-[3px]">
              <span className="flex size-[42px] items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
                <Icon name="plus" size={18} />
              </span>
            </span>
            <Text
              as="span"
              size="xs"
              weight="semibold"
              tone="muted"
              truncate
              className="max-w-full"
            >
              Tu momento
            </Text>
          </button>
        </li>

        {gente.map((persona) => (
          <li key={persona.id}>
            <a
              href={`#publicacion-${persona.itemId}`}
              data-event-id="social.wall.tab"
              className="flex w-[62px] shrink-0 flex-col items-center gap-1.5 rounded-[var(--radius-lg)] py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              {/* El anillo lima del Figma marca «tiene algo nuevo». Aquí lo tienen todos
                  los de la tira, porque estar en la tira ES haber publicado hoy. */}
              <span className="rounded-full border-2 border-[color:var(--color-primary)] p-[3px]">
                {/* SIN FOTO, A PROPOSITO. Medido contra el nodo el 30-08-2026: los OCHO
                    avatares del S1 son inicial sobre color plano, ni uno lleva foto. Aqui
                    salian fotos de banco porque el fixture trae `avatarUrl`, y es lo que
                    mas hacia que la tira no se pareciera: ocho caras de stock donde el
                    diseño pone ocho circulos de color con una letra. */}
                <AvatarPersona nombre={persona.nombre} semilla={persona.id} size={42} />
              </span>
              <Text
                as="span"
                size="xs"
                weight="semibold"
                tone="muted"
                truncate
                className="max-w-full"
              >
                {persona.nombre.split(' ')[0]}
              </Text>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
