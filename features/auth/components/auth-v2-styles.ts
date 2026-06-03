// Estilos compartidos del branding v2 para las pantallas de auth (login,
// register, recovery, 2fa...). Fuente ÚNICA: cualquier ajuste visual de
// inputs/botones/labels/socials v2 se hace aquí y lo heredan todas las
// pantallas. Solo tokens var(--brand-v2-*); cero hex literal.
//
// NOTA foco de Input: la primitiva `Input` trae un foco legacy (borde
// --color-primary + ring --color-primary-soft) pensado para el tema viejo.
// En v2 el foco es SOLO borde neón (spec Figma "foco borde neón"), así que
// anulamos el ring (`ring-0`) y dejamos un único borde lima. Sin doble efecto,
// sin recuadro oscuro.

export const inputV2ClassName = [
  'h-[var(--brand-v2-size-input-height)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'border border-[var(--brand-v2-color-border-input)]',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'text-[length:var(--brand-v2-text-input-value-size)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-input-value-weight)]',
  'px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]',
  'shadow-none',
  // Foco v2: único borde neón, sin ring ni outline (evita el doble efecto).
  'focus-visible:border-[var(--brand-v2-color-primary)]',
  'focus-visible:ring-0 focus-visible:outline-none',
].join(' ');

export const inputV2ErrorClassName = 'border border-[var(--brand-v2-color-danger)]';

export const buttonV2PrimaryClassName = [
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-primary)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--brand-v2-opacity-button-loading)]',
].join(' ');

// Botón secundario v2: gris (surface-muted), texto onyx, pill, plano.
export const buttonV2SecondaryClassName = [
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'border-0',
  'px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--brand-v2-color-surface-muted)] hover:opacity-90',
].join(' ');

// Botón social v2: círculo 48px, fondo muted, SOLO icono (oculta el label) y en
// monocromo negro fiel a Figma (no colores de marca).
export const socialButtonV2ClassName = [
  'h-[var(--brand-v2-size-social)] w-[var(--brand-v2-size-social)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'border-0',
  'shadow-none',
  'p-0',
  '[&>span:last-child]:hidden',
  '[&_svg]:brightness-0',
  'hover:bg-[var(--brand-v2-color-surface-muted)] hover:translate-y-0 hover:shadow-none',
].join(' ');

export const labelV2UppercaseClassName = [
  'font-[family-name:var(--brand-v2-font-family-display)]',
  'text-[length:var(--brand-v2-text-input-label-size)]',
  'font-[number:var(--brand-v2-text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--brand-v2-color-text-primary)]',
].join(' ');
