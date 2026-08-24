// Portada de artículo del blog.
//
// Sustituye a tres cajas grises con el literal «Cover image placeholder» y «Cover»: una
// en el destacado del hub, otra en cada tarjeta de la rejilla y otra en la cabecera del
// artículo. Un hueco gris con la palabra «placeholder» dentro no es un estado de carga,
// es un aviso al lector de que el trabajo no está terminado.
//
// La portada se DIBUJA a partir de la categoría del post: un patrón geométrico distinto
// por sección, siempre sobre el gradiente de marca y siempre por token. Se descartó usar
// fotografía de archivo por el mismo motivo que en los casos de éxito — una foto afirma
// algo concreto sobre lo que ilustra — y porque seis categorías con foto genérica acaban
// pareciéndose entre sí más que seis patrones deliberados.
//
// `variant` controla la densidad: `card` para las miniaturas de 200 px de alto, donde un
// patrón fino desaparece, y `hero` para la cabecera del artículo.

import type { BlogCategory } from '@/lib/data/blog';

type Categoria = Exclude<BlogCategory, 'all'>;

export interface ArticleCoverProps {
  category: Categoria;
  variant?: 'card' | 'hero';
  className?: string;
}

/** Ángulo del gradiente por categoría, para que dos tarjetas seguidas no se calquen. */
const ANGULO: Record<Categoria, string> = {
  'siku-ai': '144deg',
  periodizacion: '108deg',
  'casos-de-exito': '162deg',
  producto: '126deg',
  industria: '90deg',
  tutoriales: '135deg',
};

function Patron({ category, denso }: { category: Categoria; denso: boolean }) {
  const trazo = denso ? 1.6 : 1.1;
  const tinta = 'var(--color-text-strong)';

  switch (category) {
    // SIKU AI — nodos conectados: la cadena de piezas del asistente.
    case 'siku-ai':
      return (
        <g stroke={tinta} strokeWidth={trazo} fill="none" opacity="0.5">
          <title>Nodos conectados</title>
          <path d="M20 60 L55 35 L90 60 L125 35 L160 60" />
          <circle cx="20" cy="60" r="5" />
          <circle cx="55" cy="35" r="5" />
          <circle cx="90" cy="60" r="5" fill={tinta} />
          <circle cx="125" cy="35" r="5" />
          <circle cx="160" cy="60" r="5" />
        </g>
      );

    // Periodización — bloques escalonados con su semana de descarga.
    case 'periodizacion':
      return (
        <g fill={tinta} opacity="0.45">
          <title>Bloques de carga escalonada</title>
          <rect x="16" y="58" width="18" height="26" rx="3" />
          <rect x="40" y="46" width="18" height="38" rx="3" />
          <rect x="64" y="34" width="18" height="50" rx="3" />
          <rect x="88" y="66" width="18" height="18" rx="3" opacity="0.5" />
          <rect x="112" y="40" width="18" height="44" rx="3" />
          <rect x="136" y="28" width="18" height="56" rx="3" />
        </g>
      );

    // Casos de éxito — curva que sube y se estabiliza.
    case 'casos-de-exito':
      return (
        <g stroke={tinta} strokeWidth={trazo * 1.4} fill="none" opacity="0.5">
          <title>Curva de mejora</title>
          <path d="M16 78 C 50 76, 66 40, 96 34 S 140 26, 168 24" strokeLinecap="round" />
          <circle cx="168" cy="24" r="4.5" fill={tinta} stroke="none" />
        </g>
      );

    // Producto — capas apiladas.
    case 'producto':
      return (
        <g stroke={tinta} strokeWidth={trazo} fill="none" opacity="0.45">
          <title>Capas del producto</title>
          <path d="M92 22 L152 44 L92 66 L32 44 Z" />
          <path d="M32 58 L92 80 L152 58" />
          <path d="M32 72 L92 94 L152 72" opacity="0.55" />
        </g>
      );

    // Industria — barras comparadas.
    case 'industria':
      return (
        <g opacity="0.45">
          <title>Comparativa del sector</title>
          <g fill={tinta}>
            <rect x="20" y="52" width="12" height="32" rx="2" />
            <rect x="52" y="38" width="12" height="46" rx="2" />
            <rect x="84" y="60" width="12" height="24" rx="2" />
            <rect x="116" y="30" width="12" height="54" rx="2" />
            <rect x="148" y="46" width="12" height="38" rx="2" />
          </g>
          <line x1="14" y1="86" x2="168" y2="86" stroke={tinta} strokeWidth={trazo} />
        </g>
      );

    // Tutoriales — pasos numerados.
    default:
      return (
        <g stroke={tinta} strokeWidth={trazo} fill="none" opacity="0.5">
          <title>Pasos del tutorial</title>
          <line x1="30" y1="56" x2="152" y2="56" strokeDasharray="5 7" />
          <circle cx="30" cy="56" r="9" fill={tinta} stroke="none" />
          <circle cx="91" cy="56" r="9" />
          <circle cx="152" cy="56" r="9" />
        </g>
      );
  }
}

export function ArticleCover({ category, variant = 'card', className }: ArticleCoverProps) {
  const denso = variant === 'hero';
  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-[linear-gradient(var(--angulo),var(--color-primary-soft)_0%,var(--color-surface-muted)_74%)] ${className ?? ''}`}
      style={{ '--angulo': ANGULO[category] } as React.CSSProperties}
      aria-hidden="true"
    >
      <div
        className={`pointer-events-none absolute rounded-full bg-[var(--color-primary)] blur-3xl ${
          denso
            ? '-right-16 -top-24 h-64 w-64 opacity-25'
            : '-right-10 -top-16 h-40 w-40 opacity-20'
        }`}
      />
      <svg
        viewBox="0 0 184 108"
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
        role="presentation"
      >
        <Patron category={category} denso={denso} />
      </svg>
    </div>
  );
}
