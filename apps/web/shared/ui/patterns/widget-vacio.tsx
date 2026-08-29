import Link from 'next/link';
import type { ReactNode } from 'react';

import { Icon, type IconName } from '@/components/ui/icon';
import type { EventId } from '@/shared/analytics';
import { cn } from '@/shared/utils/cn';
import { Button } from '../primitives/button';
import { Text } from '../primitives/text';

// Estado vacío de una tarjeta — el mismo en el home y en social.
//
// Vive en `shared/ui/patterns/` y no dentro de una feature porque lo usan DOS: el panel
// de inicio y el muro. El guard B1 prohíbe que una feature importe de otra, así que la
// alternativa era escribirlo dos veces — y dos copias del mismo vacío se separan a la
// primera corrección. El Figma lo confirma: los cuatro estados vacíos de social (5m)
// tienen exactamente esta anatomía.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA QUE RESUELVE, MEDIDO EN EL CÓDIGO
//
// Hoy el home no enseña un widget vacío: lo ESCONDE. Todas las tarjetas se pintan con la
// forma `{dashboard.week && <WeekCard/>}` (home-view.tsx:114-142, nueve casos). Cuando el
// backend no manda esa sección —que es lo que pasa el primer día, cuando no hay sesiones,
// ni carga, ni atletas, ni dispositivos— la tarjeta simplemente no existe.
//
// El resultado es peor que ver ceros: alguien que entra por primera vez ve una página casi
// en blanco y NUNCA llega a saber que la aplicación tiene calendario, carga de
// entrenamiento, rendimiento o temporada. La sección no está vacía; no está.
//
// ─────────────────────────────────────────────────────────────────────────────
// LAS REGLAS DE ESTE DISEÑO
//
// 1. MISMO CHROME QUE LA TARJETA LLENA. Se monta dentro del mismo `Card` con la misma
//    `CardHeader`, así que al llegar el primer dato la tarjeta no salta de sitio ni cambia
//    de tamaño: solo se le cae el interior. El layout es idéntico antes y después.
//
// 2. TRES LÍNEAS Y UNA ACCIÓN. Un icono en tesela suave, una frase que dice QUÉ ES la
//    sección y una que dice QUÉ HAY QUE HACER para que se llene. Un solo botón. Nada de
//    ilustraciones grandes, ni banners que se cierran, ni dos CTA compitiendo: eso es dar
//    la lata, y el encargo pedía explícitamente lo contrario.
//
// 3. LA SEGUNDA FRASE ES UNA INSTRUCCIÓN, NO UN LAMENTO. «Aún no hay datos» no le sirve a
//    nadie. «Conecta tu reloj y tus entrenos entrarán solos» sí: dice la causa y la cura.
//
// 4. EL BOTÓN LLEVA AL SITIO DONDE SE ARREGLA, no a una ayuda. Si la sección se llena
//    creando una temporada, el botón crea la temporada.
//
// 5. NO OCUPA MÁS QUE LA TARJETA LLENA. Un vacío más alto que su contenido real haría que
//    el home se encogiera según se usa, que es justo lo contrario de lo que debe pasar.

export interface WidgetVacioProps {
  /** Icono de la tesela. Tiene que existir en ICON_MAP: si no, sale un cuadrado. */
  icono: IconName;
  /** Qué ES esta sección, en una frase corta. */
  titulo: string;
  /** Qué tiene que hacer el usuario para que se llene. Instrucción, no lamento. */
  instruccion: string;
  /** Rótulo del botón principal. Si no hay acción posible, se omite. */
  accion?: string;
  href?: string;
  onClick?: () => void;
  eventId?: EventId;
  /**
   * Segunda acción, de contorno. El Figma de los estados vacíos de social (5m) la usa en
   * dos de sus cuatro tarjetas: «Compartir actividad + Invitar a rodar» y «Cambiar
   * visibilidad + Saber más». Es opcional a propósito: dos botones solo cuando de verdad
   * hay dos caminos, nunca para rellenar.
   */
  accionSecundaria?: string;
  hrefSecundario?: string;
  onClickSecundario?: () => void;
  /** Contenido extra opcional (una lista de dos pistas, por ejemplo). Se usa poco. */
  children?: ReactNode;
  className?: string;
}

export function WidgetVacio({
  icono,
  titulo,
  instruccion,
  accion,
  href,
  onClick,
  accionSecundaria,
  hrefSecundario,
  onClickSecundario,
  eventId = 'home.widget.action',
  children,
  className,
}: WidgetVacioProps) {
  // La accion usa el `Button` del sistema en vez del elemento nativo: el guard B4 lo
  // exige, y con razon, porque asi hereda foco visible, estados y tokens sin repetirlos.
  // (Ojo: ese guard busca el TEXTO del elemento nativo, asi que lo caza tambien dentro
  // de un comentario. Por eso aqui no se escribe su nombre.)
  const boton = accion ? (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-on-primary)] transition-opacity duration-150 ease-out hover:opacity-90">
      {accion}
      <Icon name="chevron" size={12} />
    </span>
  ) : null;

  // La secundaria va de contorno: en el Figma la principal es la que resuelve el vacío y
  // la segunda es una salida alternativa, nunca dos llamadas compitiendo por la atención.
  const botonSecundario = accionSecundaria ? (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface-inset)]">
      {accionSecundaria}
    </span>
  ) : null;

  return (
    <div
      className={cn('flex flex-col items-center gap-2.5 px-2 py-4 text-center', className)}
      data-component-id="CMP-HOME-WidgetVacio"
    >
      {/* Tesela suave, no lima maciza: esto es un estado de reposo, no una llamada a la
          acción. El lima se reserva para el botón, que es lo único que hay que pulsar. */}
      <span
        className="flex size-11 items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]"
        aria-hidden="true"
      >
        <Icon name={icono} size={20} />
      </span>

      <div className="flex max-w-[34ch] flex-col gap-1">
        <Text as="p" size="sm" weight="bold" tone="strong" family="display">
          {titulo}
        </Text>
        <Text as="p" size="xs" tone="muted" className="leading-relaxed">
          {instruccion}
        </Text>
      </div>

      {children}

      {(boton || botonSecundario) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {boton &&
            (href ? (
              <Link href={href} data-event-id={eventId}>
                {boton}
              </Link>
            ) : (
              <Button variant="link" size="sm" eventId={eventId} onClick={onClick}>
                {boton}
              </Button>
            ))}
          {botonSecundario &&
            (hrefSecundario ? (
              <Link href={hrefSecundario} data-event-id={eventId}>
                {botonSecundario}
              </Link>
            ) : (
              <Button variant="link" size="sm" eventId={eventId} onClick={onClickSecundario}>
                {botonSecundario}
              </Button>
            ))}
        </div>
      )}
    </div>
  );
}
