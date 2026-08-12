import type { SVGProps } from 'react';

// Contact channel line-glyphs — misma identidad de marca que `SportGlyph`
// (`shared/ui/primitives/sport-glyph.tsx`) y que el icono de cookie del banner:
// trazo monocromo de línea, caps/joins redondos, color por token vía `currentColor`.
// Reemplazan los emojis (📧 🤝 📰 🔒 🛡️) que se usaban en las channel cards de /contact.
//
// Geometría derivada del set Lucide (grid 24). El stroke se compensa a 1.9 para
// igualar el PESO DE TRAZO relativo del set deportivo (2.21667 sobre grid 28 →
// 2.21667·24/28 = 1.9 sobre grid 24), de modo que la línea se ve idéntica a la de
// los pictogramas de deporte. NUNCA hex en el componente: el color lo pone el
// contenedor con una clase de token (p.ej. `text-[color:var(--color-text-strong)]`).

export type ContactChannelGlyphName = 'mail' | 'commercial' | 'press' | 'privacy' | 'security';

const CONTACT_GLYPH_PATHS: Record<ContactChannelGlyphName, readonly string[]> = {
  // Sobre — soporte general.
  mail: [
    'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
    'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7',
  ],
  // Apretón de manos — comercial / demos.
  commercial: [
    'm11 17 2 2a1 1 0 1 0 3-3',
    'm14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4',
    'm21 3 1 11h-2',
    'M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3',
    'M3 4h8',
  ],
  // Periódico — prensa.
  press: [
    'M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2',
    'M18 14h-8',
    'M15 18h-5',
    'M10 6h8v4h-8V6Z',
  ],
  // Candado — privacidad / DPO.
  privacy: [
    'M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z',
    'M7 11V7a5 5 0 0 1 10 0v4',
  ],
  // Escudo con check — seguridad.
  security: [
    'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z',
    'm9 12 2 2 4-4',
  ],
};

export interface ContactChannelGlyphProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Canal a representar. */
  name: ContactChannelGlyphName;
  /** Lado en px (cuadrado). Default 24. */
  size?: number;
}

/**
 * Pictograma de canal de contacto, monocromo de línea (identidad `SportGlyph`).
 * El color se hereda del contenedor (`currentColor`) → aplicar un token de color
 * en el padre/className, p.ej. `className="text-[color:var(--color-text-strong)]"`.
 */
export function ContactChannelGlyph({ name, size = 24, ...props }: ContactChannelGlyphProps) {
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
      {CONTACT_GLYPH_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
