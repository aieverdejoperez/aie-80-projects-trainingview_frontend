// Marcas de integración del Hero (Garmin · Strava · Stripe · Apple Health).
// El Figma usa los logos de marca; Lucide no los trae, así que se reconstruyen como SVG
// simplificados y reconocibles, en blanco sobre el chip onyx (heredan currentColor).
// NO son los SVG oficiales exactos de cada marca — son una réplica aproximada del diseño.

type MarkProps = { size?: number; className?: string };

function svgProps(size: number, className?: string) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'currentColor',
    className,
    'aria-hidden': true,
  } as const;
}

// Garmin — el delta/triángulo característico de la marca.
export function GarminMark({ size = 17, className }: MarkProps) {
  return (
    <svg {...svgProps(size, className)}>
      <path d="M12 3.6 21.4 20H2.6L12 3.6Zm0 4.2L6.2 17.6h11.6L12 7.8Z" />
    </svg>
  );
}

// Strava — el chevron/montaña doble icónico (path del logo).
export function StravaMark({ size = 17, className }: MarkProps) {
  return (
    <svg {...svgProps(size, className)}>
      <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
    </svg>
  );
}

// Stripe — la "S" del logotipo (path del logo).
export function StripeMark({ size = 17, className }: MarkProps) {
  return (
    <svg {...svgProps(size, className)}>
      <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.78 6.476 7.255 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305z" />
    </svg>
  );
}

// Apple Health — el corazón.
export function AppleHealthMark({ size = 17, className }: MarkProps) {
  return (
    <svg {...svgProps(size, className)}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}
