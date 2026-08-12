import type { ReactNode, SVGProps } from 'react';

// Company pillar line-glyphs — misma identidad de marca que `SportGlyph`
// (`shared/ui/primitives/sport-glyph.tsx`) y que los iconos de /contacto:
// trazo monocromo de línea, caps/joins redondos, color por token vía `currentColor`.
// Reemplazan los emojis (🤖 🌐 🏗️ 🔒) de los 4 pilares de /company.
//
// Geometría derivada del set Lucide (grid 24); el stroke se compensa a 1.9 para
// igualar el peso de trazo relativo del set deportivo (2.21667 sobre grid 28 →
// 2.21667·24/28 = 1.9 sobre grid 24). El color NUNCA es hex: lo pone el contenedor
// con una clase de token (p.ej. `text-[color:var(--color-text-strong)]`).

export type CompanyPillarGlyphName = 'intelligence' | 'ecosystem' | 'multisport' | 'privacy';

const COMPANY_PILLAR_GLYPHS: Record<CompanyPillarGlyphName, ReactNode> = {
  // Bot — inteligencia aplicada (SIKU AI).
  intelligence: (
    <>
      <path d="M12 8V4H8" />
      <path d="M18 8H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Z" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </>
  ),
  // Globo — ecosistema conectado.
  ecosystem: (
    <>
      <path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </>
  ),
  // Capas — multi-deporte real (modelo de datos unificado).
  multisport: (
    <>
      <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />
      <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />
    </>
  ),
  // Candado — privacidad por diseño.
  privacy: (
    <>
      <path d="M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
};

export interface CompanyPillarGlyphProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Pilar a representar. */
  name: CompanyPillarGlyphName;
  /** Lado en px (cuadrado). Default 30. */
  size?: number;
}

/**
 * Pictograma de pilar de marca, monocromo de línea (identidad `SportGlyph`).
 * El color se hereda del contenedor (`currentColor`) → aplicar un token de color
 * en el padre/className, p.ej. `className="text-[color:var(--color-text-strong)]"`.
 */
export function CompanyPillarGlyph({ name, size = 30, ...props }: CompanyPillarGlyphProps) {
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
      {COMPANY_PILLAR_GLYPHS[name]}
    </svg>
  );
}
