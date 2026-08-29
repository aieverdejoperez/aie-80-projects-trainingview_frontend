import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';
import { EncabezadoSeccion } from './encabezado-seccion';

// Un bloque de preguntas dentro de un formulario largo.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE, Y POR QUÉ AQUÍ
//
// El modal «Nueva factura» es el diseño de referencia del producto: agrupa sus nueve
// campos en cuatro bloques con nombre —«A quién», «Qué le cobras», «Cuándo se cobra»,
// «Para el cliente»—, cada uno abierto por una barra lima y un antetítulo en versalitas.
// Esa agrupación es lo que convierte una lista de campos en una conversación.
//
// El problema era que ese `Bloque` estaba escrito DENTRO del propio modal, local y sin
// exportar. Así que el siguiente formulario largo del producto —«Invitar al equipo»— no
// podía usarlo: nueve controles seguidos, todos al mismo peso, sin un solo rótulo que
// dijera de qué va cada tramo. Dos rejillas enormes de chapas (ocho deportes y doce
// especialidades) compitiendo con el campo de correo.
//
// Se sube a compartido en cuanto hay DOS consumidores, no antes: una pieza sin segundo
// consumidor es código muerto disfrazado de sistema de diseño.
//
// La barra y las versalitas NO se reescriben: son `EncabezadoSeccion`, que ya existía en
// `shared/ui/patterns` con exactamente ese aspecto. Este componente sólo añade el envoltorio
// y el ritmo interno, que es lo único que el modal tenía de propio.

export interface BloqueDeFormularioProps {
  /** El antetítulo en versalitas. Es una pregunta, no una categoría: «A quién invitas». */
  titulo: string;
  /**
   * Una línea de ayuda bajo el título. Opcional y corta.
   *
   * Existe porque en el modal de invitar hay bloques cuyo sentido no cabe en el título:
   * «Qué cubre esta persona» necesita decir que es opcional y para qué se usa, o el que
   * invita marca chapas por si acaso.
   */
  ayuda?: string;
  children: ReactNode;
  className?: string;
}

export function BloqueDeFormulario({
  titulo,
  ayuda,
  children,
  className,
}: BloqueDeFormularioProps) {
  return (
    <section
      className={cn('flex flex-col gap-3', className)}
      data-component-id="CMP-UI-BloqueDeFormulario"
    >
      <div className="flex flex-col gap-1">
        <EncabezadoSeccion titulo={titulo} as="h3" />
        {ayuda && (
          <p className="pl-[14px] text-2xs text-[color:var(--color-text-muted)]">{ayuda}</p>
        )}
      </div>
      {children}
    </section>
  );
}
