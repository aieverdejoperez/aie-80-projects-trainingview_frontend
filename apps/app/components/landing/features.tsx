// CMP-R001.C001-LND-Features — réplica fiel del Figma Sec-Features (11127:175).
// Sección más grande de la landing (1280×2280). Estructura:
//   head        → eyebrow gris + H2 display + subhead centrado.
//   Feature-Calendario → texto izquierda + stage/mockup calendario derecha (+ float SIKU).
//   Feature-SIKU       → stage/mockup copiloto izquierda + texto derecha (+ float stat).
//   Feature-Dashboard  → texto izquierda + stage/mockup gráfico derecha (+ float stat).
//   Feature-Trio       → 3 mini-cards (Red social · Marketplace · 8 deportes).
//
// Tokens semánticos únicamente (cero hex crudo). Los mockups del Figma son imágenes
// (chart, dots, etc.); aquí se representan con layout tokenizado clavando su spacing
// exacto del design_context. Mapeo de color del Figma a tokens de marca:
//   oliva #5c7300/#526600 → --color-primary-deep
//   lima  #cf0/#ccff00    → --color-primary
//   tintes pálidos #f8ffd6/#f4ffcc/#f3f7e1 → --color-primary-soft
//   grises neutros #1a1c1d/#52555a/#73757a/#8a8e94 → text-strong/text/text-muted/text-faint
//   superficies #fff/#fbfbfc/#f6f6f7/#eaeae8 → surface/surface-muted/border

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, type IconName } from '@/shared/ui';

type Bullet = string;

interface FeatureRow {
  eyebrow: string;
  iconName: IconName;
  title: string;
  body: string;
  bullets: Bullet[];
  ctaLabel: string;
  ctaHref: string;
  /** true → mockup a la derecha (texto izquierda); false → mockup a la izquierda. */
  mediaRight: boolean;
}

const TRIO: { iconName: IconName; title: string; body: string }[] = [
  {
    iconName: 'users',
    title: 'Red social',
    body: 'Comparte entrenos, sigue atletas y celebra logros con tu comunidad.',
  },
  {
    iconName: 'bag',
    title: 'Marketplace',
    body: 'Contrata entrenadores certificados, rutas y planes verificados.',
  },
  {
    iconName: 'mountain',
    title: '8 deportes',
    body: 'Una iconografía y métricas consistentes para cada disciplina.',
  },
];

// ── Primitivas internas de presentación (solo dentro de esta sección) ──

// Eyebrow olivo de las filas-feature (#5c7300 → primary-deep). Figma 12px / tracking 2px.
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--color-primary-deep)]">
      {children}
    </span>
  );
}

function FeatureCopy({ row }: { row: FeatureRow }) {
  return (
    <div className="flex w-full max-w-[532px] flex-col items-start gap-[18px]">
      <span
        className="flex h-[60px] w-[60px] items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-primary-soft)] text-[color:var(--color-primary-deep)]"
        aria-hidden="true"
      >
        <Icon name={row.iconName} size={28} />
      </span>
      <Eyebrow>{row.eyebrow}</Eyebrow>
      <h3 className="max-w-[440px] font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-[1.04] tracking-[-0.8px] text-[color:var(--color-text-strong)]">
        {row.title}
      </h3>
      <p className="max-w-[460px] text-[17px] leading-[1.58] text-[var(--color-text-muted)]">
        {row.body}
      </p>
      <ul className="flex flex-col gap-2.5 pt-1">
        {row.bullets.map((b) => (
          <li key={b} className="flex items-center gap-2.5">
            <span
              className="flex h-[18px] w-[18px] shrink-0 items-center justify-center text-[color:var(--color-primary-deep)]"
              aria-hidden="true"
            >
              <Icon name="check" size={18} />
            </span>
            <span className="text-[15px] text-[var(--color-text)]">{b}</span>
          </li>
        ))}
      </ul>
      <Link
        href={row.ctaHref}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors hover:text-[color:var(--color-primary-deep)]"
      >
        {row.ctaLabel}
        <Icon name="chevron-right" size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

// Stage: panel con gradiente de marca + borde + halo elíptico que contiene el mockup.
// Figma: 580×420, rounded-28, padding-40, gradiente 144° (#f3f7e1 → #fafaf9).
// `ellipsePos` controla la esquina del halo difuso según el lado del stage.
function Stage({
  children,
  ellipsePos,
}: {
  children: React.ReactNode;
  ellipsePos: 'left' | 'right';
}) {
  return (
    <div className="relative flex w-full max-w-[580px] items-center justify-center overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] p-6 sm:p-10 lg:h-[420px] bg-[linear-gradient(144deg,var(--color-primary-soft)_0%,var(--color-surface-muted)_71%)]">
      {/* halo elíptico difuso de marca */}
      <div
        className={`pointer-events-none absolute -top-[121px] h-[360px] w-[360px] rounded-full bg-[var(--color-primary)] opacity-25 blur-3xl ${
          ellipsePos === 'right' ? '-right-[40px]' : '-left-[120px]'
        }`}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-[500px]">{children}</div>
    </div>
  );
}

// Cromo de ventana reutilizable para los mockups (3 puntos + título + pill).
function ChromeBar({ title, pill }: { title: string; pill?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3">
      <span className="flex gap-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
      </span>
      <span className="flex-1 text-center text-[13px] font-semibold text-[var(--color-text-muted)]">
        {title}
      </span>
      {pill ? <span className="shrink-0">{pill}</span> : <span className="w-12" />}
    </div>
  );
}

// Marco de ventana (vis): tarjeta blanca con borde + sombra fuerte del Figma.
function MockWindow({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
      {children}
    </div>
  );
}

// Tarjeta flotante (float-siku / float-stat) posicionada sobre el stage.
function FloatCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`absolute z-10 flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] py-3 pl-3 pr-4 shadow-[var(--shadow-lg)] ${className ?? ''}`}
    >
      {children}
    </div>
  );
}

// ── Mockup: Calendario ──
function MockCalendario() {
  const days = [
    { d: 'L', n: '12', dots: 1 },
    { d: 'M', n: '13', dots: 1 },
    { d: 'X', n: '14', dots: 0 },
    { d: 'J', n: '15', dots: 1 },
    { d: 'V', n: '16', dots: 2, active: true },
    { d: 'S', n: '17', dots: 0 },
    { d: 'D', n: '18', dots: 0 },
  ];
  const sessions = [
    { icon: 'monitor', title: 'Natación', detail: '1.500 m · técnica', time: '07:00' },
    { icon: 'route', title: 'Tirada larga', detail: '18 km · Z2', time: '09:00' },
  ] as const;

  return (
    <>
      <MockWindow>
        <ChromeBar
          title="Calendario"
          pill={
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary-deep)]">
              Semana 32
            </span>
          }
        />
        <div className="flex flex-col gap-3.5 p-5">
          {/* fila de días (wk) */}
          <div className="grid grid-cols-7 gap-1.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-2.5 py-3.5">
            {days.map((day) => (
              <div key={day.n} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                  {day.d}
                </span>
                <span
                  className={
                    day.active
                      ? 'flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] font-[family-name:var(--font-display)] text-[13px] font-semibold text-[color:var(--color-on-primary)]'
                      : 'flex h-7 w-7 items-center justify-center font-[family-name:var(--font-display)] text-[13px] font-semibold text-[color:var(--color-text-strong)]'
                  }
                >
                  {day.n}
                </span>
                <span className="flex h-[5px] items-center gap-1" aria-hidden="true">
                  {Array.from({ length: day.dots }).map((_, i) => (
                    <span
                      key={`${day.n}-${i}`}
                      className="h-[5px] w-[5px] rounded-full bg-[var(--color-primary)]"
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
          {/* sesiones del día (s) */}
          {sessions.map((s) => (
            <div
              key={s.title}
              className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] py-2.5 pl-3 pr-3.5"
            >
              <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[color:var(--color-text-strong)]">
                <Icon name={s.icon} size={18} />
              </span>
              <span className="flex flex-1 flex-col gap-px">
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {s.title}
                </span>
                <span className="text-xs font-medium text-[var(--color-text-muted)]">
                  {s.detail}
                </span>
              </span>
              <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
                {s.time}
              </span>
            </div>
          ))}
        </div>
      </MockWindow>
      {/* float-siku — esquina inferior izquierda */}
      <FloatCard className="-bottom-5 -left-1">
        <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)]">
          <Icon name="zap" size={18} />
        </span>
        <span className="flex flex-col gap-px">
          <span className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            SIKU reorganizó tu semana
          </span>
          <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
            Carga equilibrada · hace 2 min
          </span>
        </span>
      </FloatCard>
    </>
  );
}

// ── Mockup: SIKU AI ──
function MockSiku() {
  const signals = [
    { label: 'Sueño', value: '6h 20m', trend: undefined },
    { label: 'Carga 7d', value: '+12%', trend: '↑' },
    { label: 'FC reposo', value: '52 ppm', trend: undefined },
  ];
  return (
    <>
      <MockWindow>
        <ChromeBar
          title="SIKU AI"
          pill={
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--color-primary-deep)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary-deep)]"
                aria-hidden="true"
              />
              En vivo
            </span>
          }
        />
        <div className="flex flex-col gap-3.5 p-5">
          {/* burbuja de mensaje (bubble) */}
          <div className="flex gap-3">
            <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[color:var(--color-on-primary)]">
              <Icon name="zap" size={20} />
            </span>
            <p className="flex-1 rounded-[var(--radius-lg)] rounded-tl-[2px] bg-[var(--color-surface-muted)] px-3.5 py-3 text-sm leading-[1.5] text-[color:var(--color-text)]">
              Tu fatiga está alta (TSB +18 bajando). Hoy mejor un rodaje suave en Z2 — ya ajusté tu
              plan.
            </p>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--color-text-muted)]">
            Basado en tus datos
          </span>
          {/* señales (sigs) */}
          <div className="grid grid-cols-3 gap-2">
            {signals.map((sig) => (
              <div
                key={sig.label}
                className="flex flex-col gap-0.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-3 py-2.5"
              >
                <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                  {sig.label}
                </span>
                <span className="flex items-center gap-1 font-[family-name:var(--font-display)] text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {sig.value}
                  {sig.trend ? (
                    <span className="font-[family-name:var(--font-body)] text-xs font-semibold text-[color:var(--color-primary-deep)]">
                      {sig.trend}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
          {/* acciones (ac) — botón sólido oscuro + outline, ambos pill */}
          <div className="flex items-center gap-2 pt-0.5">
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] px-4 py-2 text-[13px] font-semibold text-[color:var(--color-surface)]">
              Aplicar al plan
            </span>
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-[13px] font-semibold text-[color:var(--color-text-strong)]">
              Ver por qué
            </span>
          </div>
        </div>
      </MockWindow>
      {/* float-stat — esquina inferior derecha */}
      <FloatCard className="-bottom-6 -right-1">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[color:var(--color-primary-deep)]">
          <Icon name="trending" size={18} />
        </span>
        <span className="flex flex-col">
          <span className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
            +5%
          </span>
          <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
            Forma prevista (7d)
          </span>
        </span>
      </FloatCard>
    </>
  );
}

// ── Mockup: Dashboard ──
function MockDashboard() {
  const kpis = [
    { value: '82', label: 'Forma (CTL)' },
    { value: '64', label: 'Fatiga (ATL)' },
    { value: '+18', label: 'Estado (TSB)', tag: 'óptimo' },
  ];
  return (
    <>
      <MockWindow>
        <ChromeBar
          title="Rendimiento"
          pill={
            <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
              6 sem
            </span>
          }
        />
        <div className="flex flex-col gap-3.5 p-5">
          {/* cabecera del gráfico (th) */}
          <div className="flex items-center justify-between">
            <span className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[color:var(--color-text-strong)]">
              Carga de entrenamiento
            </span>
            <span className="flex items-center gap-3 text-[11px] font-medium text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-[7px] w-[7px] rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
                CTL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-[7px] w-[7px] rounded-full bg-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                ATL
              </span>
            </span>
          </div>
          {/* gráfico estilizado (chart) — representación tokenizada del asset Figma */}
          <div className="relative h-[140px] w-full" aria-hidden="true">
            <svg
              viewBox="0 0 456 140"
              preserveAspectRatio="none"
              className="h-full w-full"
              role="presentation"
            >
              <title>Curvas de carga de entrenamiento</title>
              {[28, 60, 92, 118].map((y) => (
                <line
                  key={y}
                  x1="18"
                  y1={y}
                  x2="438"
                  y2={y}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                />
              ))}
              <path
                d="M18,118 L88,108 L158,96 L228,78 L298,66 L368,50 L438,42 L438,140 L18,140 Z"
                fill="var(--color-primary)"
                opacity="0.18"
              />
              <path
                d="M18,118 L88,108 L158,96 L228,78 L298,66 L368,50 L438,42"
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2.5"
              />
              <path
                d="M18,124 L88,100 L158,110 L228,72 L298,84 L368,46 L438,56"
                fill="none"
                stroke="var(--color-text-muted)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <circle cx="438" cy="42" r="4.5" fill="var(--color-primary)" />
            </svg>
          </div>
          {/* KPIs (kr) con divisores verticales */}
          <div className="flex items-start">
            {kpis.map((k, i) => (
              <div
                key={k.label}
                className={`flex flex-1 flex-col gap-0.5 ${
                  i > 0 ? 'border-l border-[var(--color-border)] pl-4' : ''
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <span className="font-[family-name:var(--font-display)] text-[19px] font-extrabold text-[color:var(--color-text-strong)]">
                    {k.value}
                  </span>
                  {k.tag ? (
                    <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[color:var(--color-primary-deep)]">
                      {k.tag}
                    </span>
                  ) : null}
                </span>
                <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
                  {k.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </MockWindow>
      {/* float-stat — esquina inferior izquierda */}
      <FloatCard className="-bottom-6 -left-1">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[color:var(--color-primary-deep)]">
          <Icon name="trending" size={18} />
        </span>
        <span className="flex flex-col">
          <span className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
            Pico
          </span>
          <span className="text-[11px] font-medium text-[var(--color-text-muted)]">
            Forma · en 12 días
          </span>
        </span>
      </FloatCard>
    </>
  );
}

const ROWS: {
  row: FeatureRow;
  media: React.ReactNode;
  ellipse: 'left' | 'right';
}[] = [
  {
    row: {
      eyebrow: 'Planificación',
      iconName: 'calendar',
      title: 'Tu calendario que se planifica solo',
      body: 'Arrastra sesiones, reorganiza tu semana y deja que SIKU AI equilibre la carga por ti. Visualiza semanas, meses y temporadas de un vistazo.',
      bullets: [
        'Reorganización con arrastrar y soltar',
        'Equilibrio de carga automático con IA',
        'Vista semana, mes y temporada',
      ],
      ctaLabel: 'Explorar el calendario',
      ctaHref: ROUTES.auth.signUp(),
      mediaRight: true,
    },
    media: <MockCalendario />,
    ellipse: 'right',
  },
  {
    row: {
      eyebrow: 'Inteligencia · SIKU AI',
      iconName: 'zap',
      title: 'Un copiloto que entrena contigo',
      body: 'SIKU lee tu sueño, tu carga y tu frecuencia cardíaca para recomendarte cada día qué hacer — y por qué. No es un dato más: es una decisión de entrenamiento.',
      bullets: [
        'Recomendaciones diarias explicadas',
        'Ajuste automático de tu plan',
        'Predicción de forma y fatiga',
      ],
      ctaLabel: 'Descubrir SIKU AI',
      ctaHref: ROUTES.auth.signUp(),
      mediaRight: false,
    },
    media: <MockSiku />,
    ellipse: 'left',
  },
  {
    row: {
      eyebrow: 'Análisis',
      iconName: 'dashboard',
      title: 'Entiende tu rendimiento de verdad',
      body: 'Forma, fatiga, curvas de potencia y PMC. Convierte tus datos en decisiones con gráficos claros que cualquiera entiende.',
      bullets: [
        'Curva de forma (CTL) y fatiga (ATL)',
        'Curvas de potencia y zonas',
        'Tendencias por deporte y periodo',
      ],
      ctaLabel: 'Ver el dashboard',
      ctaHref: ROUTES.auth.signUp(),
      mediaRight: true,
    },
    media: <MockDashboard />,
    ellipse: 'right',
  },
];

export function Features() {
  return (
    <section
      className="flex flex-col items-center gap-20 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="producto"
      data-component-id="CMP-R001.C001-LND-Features"
      data-figma-node="11127:175"
    >
      {/* head — eyebrow gris (#8a8e94 → text-faint), no olivo */}
      <header className="flex w-full max-w-[820px] flex-col items-center gap-3 text-center">
        <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
          Todo en una plataforma
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-tight tracking-[-0.8px] text-[color:var(--color-text-strong)]">
          Todo tu deporte, en un flujo.
        </h2>
        <p className="w-full max-w-[620px] text-lg leading-[1.55] text-[var(--color-text-muted)]">
          Planifica, entrena, analiza y comparte sin salir de TrainingView. Todo conectado por los
          mismos datos.
        </p>
      </header>

      {/* Filas alternas: texto ↔ stage/mockup. gap-72 del Figma → lg:gap-[72px] */}
      <div className="flex w-full max-w-[1184px] flex-col gap-24">
        {ROWS.map(({ row, media, ellipse }, idx) => (
          <div
            key={row.title}
            className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-[72px] motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 80}ms` }}
          >
            <div className={`flex justify-center ${row.mediaRight ? 'lg:order-1' : 'lg:order-2'}`}>
              <FeatureCopy row={row} />
            </div>
            <div className={`flex justify-center ${row.mediaRight ? 'lg:order-2' : 'lg:order-1'}`}>
              <Stage ellipsePos={ellipse}>{media}</Stage>
            </div>
          </div>
        ))}
      </div>

      {/* Trio de mini-cards — gap-24, rounded-20→radius-xl, icon box pale-lime */}
      <div className="grid w-full max-w-[1184px] grid-cols-1 gap-6 md:grid-cols-3">
        {TRIO.map((card, idx) => (
          <article
            key={card.title}
            className="flex flex-col items-start gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] px-[26px] py-7 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <span
              className="flex h-[52px] w-[52px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] text-[color:var(--color-primary-deep)]"
              aria-hidden="true"
            >
              <Icon name={card.iconName} size={24} />
            </span>
            <h3 className="font-[family-name:var(--font-display)] text-[19px] font-semibold text-[color:var(--color-text-strong)]">
              {card.title}
            </h3>
            <p className="text-[15px] leading-[1.52] text-[var(--color-text-muted)]">{card.body}</p>
            <Link
              href={ROUTES.auth.signUp()}
              className="mt-auto inline-flex items-center gap-1.5 pt-1 text-[13px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:text-[color:var(--color-text-strong)]"
            >
              Saber más
              <Icon name="chevron-right" size={14} aria-hidden="true" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
