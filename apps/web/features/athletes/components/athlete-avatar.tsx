// Avatar de una persona del roster con la BALDOSA de su deporte encima.
//
// Vive en su propio archivo porque lo usan el roster y el detalle de grupo, y las dos
// pantallas tienen que enseñar a la misma persona igual: si en una el deporte es una
// baldosa de color y en la otra un icono gris de 13 px, el mismo Marc parece dos.
//
// El deporte va como `SportTile` —cuadrado del color del deporte, glifo blanco—, que es
// la marca que usan el calendario y la cabecera de sesión. No un icono suelto teñido.

'use client';

import { cn } from '@/lib/utils/cn';
import { SportTile } from '@/shared/ui';

/** Iniciales del nombre: dos como mucho. */
export function initialsOf(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}

export function AthleteAvatar({
  name,
  sport,
  className,
}: {
  name: string;
  sport: string;
  className?: string;
}) {
  return (
    <span className={cn('relative size-10 shrink-0', className)}>
      <span className="flex size-10 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[13px] font-bold text-[color:var(--color-surface)]">
        {initialsOf(name)}
      </span>
      <SportTile
        sport={sport}
        size={19}
        className="absolute -bottom-1 -right-1 ring-2 ring-[color:var(--color-surface)]"
      />
    </span>
  );
}
