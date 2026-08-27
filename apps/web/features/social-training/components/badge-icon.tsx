'use client';

// Insignia de gamificación — Figma S11 «Logros e insignias».
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTABA MAL
//
// El dato SÍ traía el dibujo de cada insignia (`GamificationBadgeSchema.iconUrl`, y el
// fixture lo rellena: `.../badges/100k.svg`) y la pantalla lo TIRABA: el hub llamaba a
// este componente con `iconName="star"` fijo, así que las cuatro insignias del atleta
// salían siendo la misma estrella. Es el mismo fallo que el `sportIcon: 'session'` del
// panel de inicio: un icono constante donde el dato traía variedad.
//
// Y el color salía de `level % 5 + 1`, o sea de UNA CUENTA SOBRE EL NIVEL DEL USUARIO,
// no de la insignia. Un atleta de nivel 7 veía todas sus insignias ámbar y al subir a
// nivel 8 se le volvían rojas. Eso no es información, es ruido con aspecto de dato.
//
// Ahora: se pinta el dibujo que manda el backend, y si no hay o no carga, una copa en
// lima. Sin colores derivados de nada.
//
// (`duration-[color:var(--motion-duration-fast)]` y `ease-[color:...]` estaban escritos
// así y el primero NO EMITE NINGUNA REGLA — comprobado contra el CSS compilado: `color:`
// solo vale en utilidades de color. La transición se escribe con valores directos.)

import { useState } from 'react';

import { Icon } from '@/components/ui/icon';

interface BadgeIconProps {
  /** Dibujo que manda el backend. Si falta o falla, se cae a la copa. */
  iconUrl?: string | null;
  /** Nombre de la insignia — va al `alt`, no se pinta aquí. */
  nombre: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: 'size-10',
  md: 'size-16',
  lg: 'size-24',
} as const;

const ICON_SIZES = { sm: 16, md: 24, lg: 40 } as const;

export function BadgeIcon({ iconUrl, nombre, size = 'md' }: BadgeIconProps) {
  const [fallo, setFallo] = useState(false);
  const hayDibujo = Boolean(iconUrl) && !fallo;

  return (
    <div
      className={`relative flex ${SIZES[size]} items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)] ring-2 ring-[color:var(--color-primary)] ring-offset-2 ring-offset-[color:var(--color-surface)] transition-transform duration-150 ease-out hover:scale-105`}
    >
      {hayDibujo ? (
        // Imagen remota del catálogo de insignias, con tamaño fijo y conocido.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={iconUrl ?? ''}
          alt={nombre}
          className="size-3/5 object-contain"
          loading="lazy"
          onError={() => setFallo(true)}
        />
      ) : (
        <Icon name="trophy" size={ICON_SIZES[size]} />
      )}
    </div>
  );
}
