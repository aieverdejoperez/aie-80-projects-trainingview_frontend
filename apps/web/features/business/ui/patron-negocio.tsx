import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

// EL PATRÓN VISUAL DE NEGOCIO, en un solo sitio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// El modal «Nueva factura» (`CMP-R032-NewInvoiceModal`) es el diseño de referencia del
// módulo. Pero su lenguaje estaba escrito DENTRO del propio modal —`Bloque`, `Field`,
// `Row`, `inputClass`, todos locales y sin exportar—, así que las cinco pantallas de
// Negocio no podían usarlo aunque quisieran. Y no lo usaban: cada una se inventó el suyo.
//
// Lo que había, medido pantalla a pantalla:
//
//   · TRES RITMOS de contenedor: `gap-3` (Resumen, Informes), `gap-4` (Clientes,
//     Facturación), `gap-5` (Servicios).
//   · CINCO TAMAÑOS de cabecera conviviendo: `text-2xl` de página, `text-[15px]` de
//     tarjeta en Servicios, `text-[13px]` de sección en Resumen e Informes, `text-2xs` de
//     rótulo, `text-3xs` de columna de tabla.
//   · CUATRO RADIOS escritos a mano —`rounded-[16px]`, `[12px]`, `[10px]`, `[8px]`—
//     cuando `--radius-xl` vale exactamente 16 px y existe desde siempre.
//   · DOS IDIOMAS DE RÓTULO: el mono-versalitas-gris (`font-mono text-2xs uppercase
//     tracking-[0.08em] text-label`) y el del modal (`text-xs font-semibold text-strong`).
//     El propio modal dejó escrito por qué rechazó el primero: nueve campos con ese rótulo
//     se leen como una lista de códigos, no como las preguntas que son.
//   · TRES COPIAS de `Card`/`CardHead`/`Notice` —Resumen e Informes son copia literal— y
//     YA HABÍAN DIVERGIDO: el `CardHead` de Informes lleva `flex-wrap` y el de Resumen no;
//     el `DataLabel` de uno acepta `className` y el del otro no. Misma pieza, dos firmas.
//   · Y `Facturación`, la pantalla que CONTIENE el modal de referencia, es la que menos se
//     le parece: ni una sola sección con rótulo.
//
// Aquí no se inventa nada nuevo: se extrae lo que el modal ya hacía bien y se le pone
// nombre. El encabezado de sección NO se reescribe —ya existía en el sistema de diseño
// (`shared/ui/patterns/encabezado-seccion.tsx`) con la misma barra lima y las mismas
// versalitas— y ninguna de las cinco pantallas lo usaba.

// CUATRO PIEZAS QUITADAS DE AQUI, Y POR QUE.
//
// Este fichero nacio con seis exportaciones y solo dos consumidor: `TarjetaNegocio`,
// `FilaDato`, `RotuloDato` y `CifraNegocio` tenian CERO usos el mismo dia en que se
// escribieron. Exportar piezas «para cuando hagan falta» es codigo muerto recien nacido, y
// encima hace creer que hay mas patron adoptado del que hay — que es justo lo que decia de
// mas el mensaje del commit anterior.
//
// LO QUE SI QUEDA PENDIENTE, y es lo que esas piezas venian a resolver: `Card`, `CardHead`
// y `DataLabel` estan duplicados palabra por palabra entre `dashboard-view.tsx` y
// `reports-view.tsx`, y YA HABIAN DIVERGIDO (el `CardHead` de Informes lleva `flex-wrap` y
// el de Resumen no; el `DataLabel` de uno acepta `className` y el del otro no). Cuando se
// unifiquen, la pieza compartida vuelve aqui — con consumidores desde el primer minuto.

/**
 * El aviso: informativo o de avería.
 *
 * Había tres copias de esto —`Notice` en Resumen, en Informes y en Facturación— más el
 * `FormNotice` del chasis viejo de formularios. Cuatro piezas para lo mismo.
 */
export function AvisoNegocio({
  children,
  tono = 'info',
}: {
  children: ReactNode;
  tono?: 'info' | 'error';
}) {
  return (
    <p
      role={tono === 'error' ? 'alert' : undefined}
      className={cn(
        'rounded-[var(--radius-md)] px-3.5 py-2.5 text-xs font-semibold',
        tono === 'error'
          ? 'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger-strong)]'
          : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]',
      )}
    >
      {children}
    </p>
  );
}

/**
 * El ancho y el ritmo de una pantalla de Negocio.
 *
 * Cuatro de las cinco se centraban a `max-w-[1440px]` y Servicios no, así que esa sola se
 * estiraba a pantalla completa. Y cada una llevaba un `gap` distinto. Aquí se fija: 1440 y
 * `gap-5`, que es el ritmo del cuerpo del modal de referencia.
 */
export function PantallaNegocio({
  children,
  pageId,
  figmaFrame,
  className,
}: {
  children: ReactNode;
  pageId: string;
  /**
   * Marcador del nodo de Figma. Va como prop y NO como `data-figma-frame` suelto: un
   * atributo `data-*` escrito sobre un componente de React —y no sobre una etiqueta del
   * DOM— no llega a ninguna parte, se descarta en silencio. Compila igual, y el marcador
   * desaparece de la pantalla sin que nadie se entere.
   */
  figmaFrame?: string;
  className?: string;
}) {
  return (
    <div
      data-page-id={pageId}
      data-figma-frame={figmaFrame}
      className={cn('mx-auto flex w-full max-w-[1440px] flex-col gap-5', className)}
    >
      {children}
    </div>
  );
}
