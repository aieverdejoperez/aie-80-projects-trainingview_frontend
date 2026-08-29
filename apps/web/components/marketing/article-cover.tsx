// Portada de artículo del blog.
//
// V2 — POR QUÉ SE REHIZO
//
// La v1 era un gradiente lima muy claro con cuatro o cinco formas grises finas encima.
// Sobre el fondo blanco de la página no tenía casi contraste, las siete se parecían entre
// sí y a tamaño de tarjeta (200 px de alto) el trazo se perdía. Parecía un wireframe, no
// una portada.
//
// La v2 mantiene el papel como base pero le mete cuatro capas —rejilla de estructura,
// halo de marca, motivo geométrico con peso y grano— para que haya profundidad de
// verdad y no una silueta plana de cuatro líneas grises.
//
// La paleta es la MISMA que la de las portadas ilustradas de public/blog: papel, tinta
// y lima. Un artículo futuro sin ilustración tiene que caer en la misma familia visual,
// no en un rectángulo negro que desentone al lado de los otros seis.
//
// Cuando el post trae `coverSrc`, manda la imagen y esto no se dibuja. Este componente es
// el suelo: un artículo sin foto tiene que verse igual de acabado que uno con ella.
//
// El fondo es `--color-on-primary` y no `--color-text-strong` a propósito: `text-strong`
// se invierte a blanco en los temas oscuros y la portada se volvería un rectángulo
// blanco. `on-primary` es la tinta que va SOBRE el lima, así que se mantiene oscura en
// los 19 temas — que es justo la garantía que necesita una portada.

import type { BlogCategory } from '@/lib/data/blog';
import Image from 'next/image';

type Categoria = Exclude<BlogCategory, 'all'>;

export interface ArticleCoverProps {
  category: Categoria;
  /** Portada real del post. Si viene, manda y no se dibuja nada. */
  src?: string;
  /** Texto alternativo. Las portadas son decorativas: por defecto van vacías. */
  alt?: string;
  /** `hero` sube la densidad del motivo; `card` la baja para 200 px de alto. */
  variant?: 'card' | 'hero';
  /** Le dice a next/image cuánto ancho ocupa, para no servir 1600 px a una tarjeta. */
  sizes?: string;
  className?: string;
}

/**
 * Cada categoría tiene su sitio del halo y su ángulo de rejilla, para que dos tarjetas
 * seguidas en la rejilla del hub no se vean calcadas.
 */
const AMBIENTE: Record<Categoria, { halo: string; giro: number }> = {
  'siku-ai': { halo: '72% 22%', giro: -12 },
  periodizacion: { halo: '24% 78%', giro: 8 },
  'casos-de-exito': { halo: '80% 74%', giro: -6 },
  producto: { halo: '30% 24%', giro: 14 },
  industria: { halo: '52% 84%', giro: -18 },
  tutoriales: { halo: '18% 46%', giro: 10 },
};

const LIMA = 'var(--color-primary)';
// Tinta estable en los 19 temas: 'on-primary' es la que va SOBRE el lima, así que no
// se invierte a blanco como haría 'text-strong' en los temas oscuros.
const TINTA = 'var(--color-on-primary)';

function Motivo({ category, k }: { category: Categoria; k: number }) {
  // `k` escala el trazo: en tarjeta pequeña un trazo de 1 px se evapora.
  switch (category) {
    // Sistema frente a ruido: una retícula exacta y su eco desalineado.
    case 'siku-ai':
      return (
        <>
          <g stroke={TINTA} strokeWidth={1.1 * k} opacity="0.28">
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={`r${i}`} d={`M42 ${28 + i * 13} H 150`} />
            ))}
          </g>
          <g stroke={LIMA} strokeWidth={2.1 * k} strokeLinecap="round">
            <path d="M42 80 L68 52 L94 66 L120 34 L150 44" fill="none" />
          </g>
          <g fill={LIMA}>
            {[
              [42, 80],
              [68, 52],
              [94, 66],
              [120, 34],
              [150, 44],
            ].map(([x, y]) => (
              <circle key={`n${x}`} cx={x} cy={y} r={3.1 * k} />
            ))}
          </g>
          <g stroke={TINTA} strokeWidth={1.4 * k} opacity="0.45" strokeDasharray="3 5">
            <path d="M42 92 L70 74 L92 88 L124 58 L150 70" fill="none" />
          </g>
        </>
      );

    // Carga escalonada con su valle de descarga cada cuatro.
    case 'periodizacion': {
      const alturas = [22, 32, 42, 16, 34, 46, 56, 20];
      return (
        <>
          <g>
            {alturas.map((h, i) => (
              <rect
                key={`b${i}-${h}`}
                x={30 + i * 17}
                y={92 - h}
                width={11}
                height={h}
                rx={2.5}
                fill={i === 3 || i === 7 ? TINTA : LIMA}
                opacity={i === 3 || i === 7 ? 0.5 : 0.92}
              />
            ))}
          </g>
          <path d="M30 92 H 168" stroke={TINTA} strokeWidth={1.2 * k} opacity="0.5" fill="none" />
        </>
      );
    }

    // La curva que sube y se estabiliza, con su banda de dispersión.
    case 'casos-de-exito':
      return (
        <>
          <path
            d="M28 88 C 62 86, 78 46, 108 38 S 152 28, 172 26 L 172 96 L 28 96 Z"
            fill={LIMA}
            opacity="0.14"
          />
          <path
            d="M28 88 C 62 86, 78 46, 108 38 S 152 28, 172 26"
            stroke={LIMA}
            strokeWidth={2.6 * k}
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M28 94 C 64 92, 82 62, 110 56 S 154 48, 172 46"
            stroke={TINTA}
            strokeWidth={1.3 * k}
            fill="none"
            opacity="0.4"
            strokeDasharray="4 6"
          />
          <circle cx="172" cy="26" r={4.2 * k} fill={LIMA} />
        </>
      );

    // Tres planos sellados por un eje.
    case 'producto':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <path
              key={`p${i}`}
              d={`M100 ${30 + i * 20} L158 ${52 + i * 20} L100 ${74 + i * 20} L42 ${52 + i * 20} Z`}
              fill={i === 0 ? LIMA : TINTA}
              opacity={i === 0 ? 0.9 : 0.2 - i * 0.05}
              stroke={i === 0 ? 'none' : TINTA}
              strokeWidth={1.1 * k}
            />
          ))}
          <path
            d="M100 20 V 118"
            stroke={LIMA}
            strokeWidth={1.6 * k}
            opacity="0.55"
            strokeDasharray="5 5"
          />
        </>
      );

    // Panorámica: campos comparados con horizonte.
    case 'industria': {
      const cols = [30, 46, 58, 38, 66, 50, 72, 42];
      return (
        <>
          <g>
            {cols.map((h, i) => (
              <rect
                key={`c${i}-${h}`}
                x={24 + i * 19}
                y={94 - h}
                width={9}
                height={h}
                rx={1.5}
                fill={i % 3 === 1 ? LIMA : TINTA}
                opacity={i % 3 === 1 ? 0.9 : 0.22}
              />
            ))}
          </g>
          <path d="M18 94 H 176" stroke={TINTA} strokeWidth={1.2 * k} opacity="0.45" />
          <path
            d="M18 62 H 176"
            stroke={LIMA}
            strokeWidth={1 * k}
            opacity="0.3"
            strokeDasharray="2 6"
          />
        </>
      );
    }

    // Paso a paso: entra, pasa por el control, sale.
    default:
      return (
        <>
          <path
            d="M22 62 H 172"
            stroke={TINTA}
            strokeWidth={1.3 * k}
            opacity="0.3"
            strokeDasharray="4 7"
          />
          <path d="M22 62 H 100" stroke={LIMA} strokeWidth={2.4 * k} strokeLinecap="round" />
          {[
            [40, 1],
            [100, 1],
            [160, 0],
          ].map(([x, lleno]) => (
            <circle
              key={`s${x}`}
              cx={x}
              cy={62}
              r={8 * k}
              fill={lleno ? LIMA : 'none'}
              stroke={lleno ? 'none' : TINTA}
              strokeWidth={1.5 * k}
              opacity={lleno ? 0.95 : 0.45}
            />
          ))}
        </>
      );
  }
}

export function ArticleCover({
  category,
  src,
  alt = '',
  variant = 'card',
  sizes = '(min-width: 1024px) 420px, 100vw',
  className,
}: ArticleCoverProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={`object-cover ${className ?? ''}`}
        // La portada es lo primero que se ve del artículo abierto: en `hero` se pide
        // con prioridad para que no entre después del texto.
        priority={variant === 'hero'}
      />
    );
  }

  const hero = variant === 'hero';
  const k = hero ? 1 : 1.35;
  const { halo, giro } = AMBIENTE[category];
  const uid = `cv-${category}-${variant}`;

  return (
    <div
      className={`absolute inset-0 overflow-hidden bg-[var(--color-surface-muted)] ${className ?? ''}`}
      aria-hidden="true"
    >
      {/* 1 · Rejilla de fondo: da escala y evita el negro plano. */}
      <div
        className="absolute inset-0 opacity-[0.10]"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-on-primary) 1px, transparent 1px), linear-gradient(90deg, var(--color-on-primary) 1px, transparent 1px)',
          backgroundSize: hero ? '34px 34px' : '22px 22px',
          transform: `rotate(${giro / 3}deg) scale(1.35)`,
        }}
      />

      {/* 2 · Halo de marca: la única fuente de luz de la composición. */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(58% 74% at ${halo}, color-mix(in srgb, var(--color-primary) 62%, transparent) 0%, transparent 68%)`,
        }}
      />

      {/* 3 · Motivo geométrico por categoría. */}
      <svg
        viewBox="0 0 200 124"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        role="presentation"
      >
        <title>Portada</title>
        <defs>
          <filter id={`${uid}-grano`} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="3"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <g transform={`rotate(${giro} 100 62)`}>
          <Motivo category={category} k={k} />
        </g>
        {/* 4 · Grano: quita el aspecto de vector limpio de plantilla. */}
        <rect
          width="100%"
          height="100%"
          filter={`url(#${uid}-grano)`}
          opacity="0.10"
          style={{ mixBlendMode: 'overlay' }}
        />
      </svg>

      {/* 5 · Viñeta inferior, para que la pastilla de categoría siempre tenga fondo. */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-on-primary)_22%,transparent),transparent)]" />
    </div>
  );
}
