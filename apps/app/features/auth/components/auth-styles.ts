// Estilos compartidos del branding v2 para las pantallas de auth (login,
// register, recovery, 2fa...). Fuente ÚNICA: cualquier ajuste visual de
// inputs/botones/labels/socials v2 se hace aquí y lo heredan todas las
// pantallas. Solo tokens var(--*); cero hex literal.
//
// NOTA foco de Input: la primitiva `Input` trae un foco legacy (borde
// --color-primary + ring --color-primary-soft) pensado para el tema viejo.
// En v2 el foco es SOLO borde neón (spec Figma "foco borde neón"), así que
// anulamos el ring (`ring-0`) y dejamos un único borde lima. Sin doble efecto,
// sin recuadro oscuro.

export const inputClassName = [
  'h-[var(--size-input-height)]',
  'rounded-[var(--radius-pill)]',
  'border border-[var(--color-border)]',
  'bg-[var(--color-surface-muted)]',
  'text-[var(--color-text-strong)]',
  'text-[length:var(--text-input-value-size)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-input-value-weight)]',
  'px-[var(--space-input-px)] py-[var(--space-input-py)]',
  'shadow-none',
  // Foco v2: único borde neón, sin ring ni outline (evita el doble efecto).
  'focus-visible:border-[var(--color-primary)]',
  'focus-visible:ring-0 focus-visible:outline-none',
].join(' ');

export const inputErrorClassName = 'border border-[var(--color-danger)]';

export const buttonPrimaryClassName = [
  'h-auto',
  'rounded-[var(--radius-pill)]',
  'bg-[var(--color-primary)]',
  'text-[var(--color-text-strong)]',
  'px-[var(--space-button-px)] py-[var(--space-button-py)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-button-label-weight)]',
  'text-[length:var(--text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--opacity-button-loading)]',
].join(' ');

// Botón secundario v2: gris (surface-muted), texto onyx, pill, plano.
export const buttonSecondaryClassName = [
  'h-auto',
  'rounded-[var(--radius-pill)]',
  'bg-[var(--color-surface-muted)]',
  'text-[var(--color-text-strong)]',
  'border-0',
  'px-[var(--space-button-px)] py-[var(--space-button-py)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-button-label-weight)]',
  'text-[length:var(--text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--color-surface-muted)] hover:opacity-90',
].join(' ');

// Botón social v2: círculo 48px, fondo muted, SOLO icono (oculta el label) y en
// monocromo negro fiel a Figma (no colores de marca).
export const socialButtonClassName = [
  'h-[var(--size-social)] w-[var(--size-social)]',
  'rounded-[var(--radius-pill)]',
  'bg-[var(--color-surface-muted)]',
  'border-0',
  'shadow-none',
  'p-0',
  '[&>span:last-child]:hidden',
  '[&_svg]:brightness-0',
  'hover:bg-[var(--color-surface-muted)] hover:translate-y-0 hover:shadow-none',
].join(' ');

export const labelUppercaseClassName = [
  'font-[family-name:var(--font-display)]',
  'text-[length:var(--text-input-label-size)]',
  'font-[number:var(--text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--color-text-strong)]',
].join(' ');
