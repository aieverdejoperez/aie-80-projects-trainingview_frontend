import type { ReactNode, SVGProps } from 'react';

// Pricing add-on line-glyphs — misma identidad de marca que `SportGlyph`
// (`shared/ui/primitives/sport-glyph.tsx`) y que los iconos de /contacto y /company:
// trazo monocromo de línea, caps/joins redondos, color por token vía `currentColor`.
// Reemplazan los emojis (🎯 🏛️ 🩺 🤖 🛒) de las cards de add-ons de /pricing.
//
// Geometría derivada del set Lucide (grid 24); el stroke se compensa a 1.9 para
// igualar el peso de trazo relativo del set deportivo (2.21667 sobre grid 28 →
// 2.21667·24/28 = 1.9 sobre grid 24). El color NUNCA es hex: lo pone el contenedor
// con una clase de token (p.ej. `text-[color:var(--color-text-strong)]`).

export type PricingAddonGlyphName = 'coach' | 'club' | 'health' | 'siku' | 'trainlink';

const PRICING_ADDON_GLYPHS: Record<PricingAddonGlyphName, ReactNode> = {
  // Diana — Coach Pack (foco en la cartera de atletas).
  coach: (
    <>
      <path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />
      <path d="M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z" />
      <path d="M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
    </>
  ),
  // Edificio institucional — Club Pack.
  club: (
    <>
      <path d="M3 22h18" />
      <path d="M6 18v-7" />
      <path d="M10 18v-7" />
      <path d="M14 18v-7" />
      <path d="M18 18v-7" />
      <path d="M12 2 20 7H4Z" />
    </>
  ),
  // Estetoscopio — Health Pack.
  health: (
    <>
      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
      <path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4" />
      <path d="M22 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" />
    </>
  ),
  // Bot — SIKU Extra (IA).
  siku: (
    <>
      <path d="M12 8V4H8" />
      <path d="M18 8H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Z" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </>
  ),
  // Carrito — Train-Link Pro (marketplace).
  trainlink: (
    <>
      <path d="M9 21a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" />
      <path d="M20 21a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </>
  ),
};

export interface PricingAddonGlyphProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Add-on a representar. */
  name: PricingAddonGlyphName;
  /** Lado en px (cuadrado). Default 28. */
  size?: number;
}

/**
 * Pictograma de add-on de pricing, monocromo de línea (identidad `SportGlyph`).
 * El color se hereda del contenedor (`currentColor`) → aplicar un token de color
 * en el padre/className, p.ej. `className="text-[color:var(--color-text-strong)]"`.
 */
export function PricingAddonGlyph({ name, size = 28, ...props }: PricingAddonGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {PRICING_ADDON_GLYPHS[name]}
    </svg>
  );
}
