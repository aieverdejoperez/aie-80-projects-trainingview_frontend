// Avatares de personas del roster. Dos piezas, un solo círculo.
//
// Vive en su propio archivo porque lo usan el roster, el detalle de grupo y el buscador
// del diálogo de invitar, y las tres pantallas tienen que enseñar a la misma persona
// igual: si en una el deporte es una baldosa de color y en la otra un icono gris de
// 13 px, el mismo Marc parece dos.
//
// · `PersonAvatar` — el círculo: FOTO si la hay, iniciales si no. Es la base.
// · `AthleteAvatar` — ese círculo con la BALDOSA de su deporte encima, para el roster.
//
// Se separaron cuando llegó el buscador de invitados: allí sugieres a gente que todavía
// no entrena contigo y de la que NO se sabe el deporte. Pintar una baldosa de "running"
// por defecto sería inventarse un dato de una persona real, así que el buscador usa el
// círculo desnudo. Y se hizo aquí, en el archivo que ya existía, en vez de escribir la
// cuarta copia de "un span redondo con dos letras" que ya hay repartidas por el repo.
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

export function PersonAvatar({
  name,
  /**
   * Iniciales YA CALCULADAS por el servidor cuando el endpoint las manda
   * (`InviteCandidate.initials`, `MutualContact.initials`). Si no vienen se derivan del
   * nombre: es el mismo cálculo, pero preferimos las del servidor para que la misma
   * persona no salga con iniciales distintas en dos pantallas.
   */
  initials,
  avatarUrl,
  size = 40,
  className,
}: {
  name: string;
  initials?: string | null;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}) {
  // La tipografía se escala con el círculo: unas iniciales de 13 px dentro de un avatar
  // de 32 px se salen, y a 56 px se quedan diminutas.
  const fontSize = Math.round(size * 0.33);

  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-text-strong)] font-bold text-[color:var(--color-surface)]',
        className,
      )}
      style={{ width: size, height: size, fontSize }}
    >
      {avatarUrl ? (
        // `alt` vacío a propósito: el nombre ya está escrito al lado, en texto. Repetirlo
        // en el alt hace que el lector de pantalla lo lea dos veces por fila. `<img>` y no
        // `next/image` porque la URL es un avatar remoto arbitrario (o un data: URI en los
        // mocks) y el optimizador exige lista de dominios — mismo criterio que
        // `features/account/components/avatar-upload.tsx`.
        <img src={avatarUrl} alt="" className="size-full object-cover" />
      ) : (
        initials?.trim() || initialsOf(name)
      )}
    </span>
  );
}

export function AthleteAvatar({
  name,
  sport,
  avatarUrl,
  className,
}: {
  name: string;
  sport: string;
  avatarUrl?: string | null;
  className?: string;
}) {
  return (
    <span className={cn('relative size-10 shrink-0', className)}>
      <PersonAvatar name={name} avatarUrl={avatarUrl} size={40} />
      <SportTile
        sport={sport}
        size={19}
        className="absolute -bottom-1 -right-1 ring-2 ring-[color:var(--color-surface)]"
      />
    </span>
  );
}
