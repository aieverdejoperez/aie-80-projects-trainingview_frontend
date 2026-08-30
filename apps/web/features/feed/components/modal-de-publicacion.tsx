'use client';

// «Tu momento» — el compositor, en su sitio del nodo.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUE EXISTE ESTE ENVOLTORIO
//
// Medido contra el nodo el 30-08-2026: el S1 (`19135:7401`) NO TIENE COMPOSITOR. Entre la
// tira de «Momentos de hoy» y la primera publicación no hay nada — la lista empieza ahí.
// Lo que el diseño ofrece para publicar es la PRIMERA casilla de la tira, «+ Tu momento»
// (`19135:7431` / `19135:7434`).
//
// Aquí el compositor iba suelto en el flujo, ocupando el mejor sitio de la pantalla, y el
// «+» de la tira se limitaba a llevarle el foco. O sea: dos cosas para lo mismo, y la
// pantalla dejaba de parecerse al diseño justo en su parte más visible.
//
// La función NO se pierde: el compositor entra entero —su límite de caracteres, su
// contador, sus menciones y su aviso de error— dentro de este diálogo. Cambia la puerta,
// no lo que hay detrás.
//
// El diálogo sigue el mismo patrón que `modal-compartir.tsx` y `modal-crear-reto.tsx`: ESC
// cierra, el foco entra al abrir, y pulsar fuera cierra.

import { Icon } from '@/components/ui/icon';
import { Button, Text } from '@/shared/ui';
import { useEffect, useRef } from 'react';
import { CompositorDePublicacion } from './compositor-de-publicacion';

export interface ModalDePublicacionProps {
  publicando: boolean;
  error: boolean;
  onCerrar: () => void;
  onPublicar: (texto: string) => void;
}

export function ModalDePublicacion({
  publicando,
  error,
  onCerrar,
  onPublicar,
}: ModalDePublicacionProps) {
  const cajaRef = useRef<HTMLDivElement>(null);

  // ESC cierra y el foco entra. Sin esto el diálogo se abre y el teclado se queda fuera,
  // que es la forma más habitual de que un modal sea inservible sin ratón.
  useEffect(() => {
    cajaRef.current?.focus();
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onCerrar]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: mismo patrón que el resto de modales del
    // proyecto (`modal-compartir`, `cookie-banner`); `<dialog>` cambia el manejo de foco y
    // el bloqueo de scroll, y no se migra uno solo.
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 px-4 py-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tu-momento-titulo"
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
        data-component-id="CMP-S1-TuMomento"
        data-figma-frame="19135:7431"
        className="flex max-h-full w-full max-w-[560px] flex-col gap-4 overflow-y-auto rounded-[var(--radius-xl)] bg-[color:var(--color-surface)] p-5 shadow-xl outline-none"
      >
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Text
              as="h2"
              id="tu-momento-titulo"
              size="lg"
              weight="bold"
              tone="strong"
              family="display"
            >
              Tu momento
            </Text>
            <Text as="p" size="xs" tone="muted">
              Cuenta cómo ha ido. Lo verá quien te sigue.
            </Text>
          </div>
          <Button
            eventId="feed.post.create"
            variant="ghost"
            size="sm"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="size-8 shrink-0 p-0"
          >
            <Icon name="x" size={16} />
          </Button>
        </div>

        <CompositorDePublicacion
          iniciales="TU"
          publicando={publicando}
          error={error}
          onPublicar={onPublicar}
        />
      </div>
    </div>
  );
}
