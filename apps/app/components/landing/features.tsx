// CMP-R001.C001-LND-Features — réplica fiel del Figma Sec-Features (11127:175).
// Sección más grande de la landing (1280×2280). Estructura:
//   head        → chip + H2 display + subhead centrado.
//   Feature-Calendario → texto izquierda + mockup calendario derecha (+ float SIKU).
//   Feature-SIKU       → mockup copiloto izquierda + texto derecha (+ float stat).
//   Feature-Dashboard  → texto izquierda + mockup gráfico derecha (+ float stat).
//   Feature-Trio       → 3 mini-cards (Red social · Marketplace · 8 deportes).
// Tokens semánticos únicamente; mockups representados con layout tokenizado
// (no hay assets binarios exportados desde Figma para estas visualizaciones).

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

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-2xs font-bold uppercase tracking-[0.12em] text-[color:var(--color-primary)]">
      {children}
    </span>
  );
}

function FeatureCopy({ row }: { row: FeatureRow }) {
  return (
    <div className="flex w-full max-w-[532px] flex-col gap-5">
      <span
        className="flex h-[60px] w-[60px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]"
        aria-hidden="true"
      >
        <Icon name={row.iconName} size={28} />
      </span>
      <div className="flex flex-col gap-4">
        <Eyebrow>{row.eyebrow}</Eyebrow>
        <h3 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.1] text-[color:var(--color-text-strong)]">
          {row.title}
        </h3>
        <p className="text-md leading-[26px] text-[var(--color-text)]">{row.body}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {row.bullets.map((b) => (
          <li key={b} className="flex items-center gap-2.5">
            <span
              className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[color:var(--color-primary)]"
              aria-hidden="true"
            >
              <Icon name="check" size={18} />
            </span>
            <span className="text-base text-[var(--color-text)]">{b}</span>
          </li>
        ))}
      </ul>
      <Link
        href={row.ctaHref}
        className="inline-flex items-center gap-1.5 text-base font-semibold text-[color:var(--color-text-strong)] transition-colors hover:text-[color:var(--color-primary)]"
      >
        {row.ctaLabel}
        <Icon name="chevron-right" size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

// Cromo de ventana reutilizable para los mockups (3 puntos + título + pill).
function ChromeBar({ title, pill }: { title: string; pill?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3.5">
      <span className="flex gap-1.5" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
      </span>
      <span className="flex-1 text-center text-xs font-medium text-[var(--color-text-muted)]">
        {title}
      </span>
      {pill ? <span className="shrink-0">{pill}</span> : <span className="w-12" />}
    </div>
  );
}

function MockShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full max-w-[580px]">
      {/* halo difuso de marca */}
      <div
        className="pointer-events-none absolute -right-10 -top-16 h-[280px] w-[280px] rounded-full bg-[var(--color-accent)] opacity-40 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative">{children}</div>
    </div>
  );
}

function FloatCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`absolute z-10 flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 shadow-[var(--shadow-lg)] ${className ?? ''}`}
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
    <MockShell>
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
        <ChromeBar
          title="Calendario"
          pill={
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-2xs font-medium text-[var(--color-text-muted)]">
              Semana 32
            </span>
          }
        />
        <div className="flex flex-col gap-3 p-5">
          {/* fila de días */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => (
              <div key={day.n} className="flex flex-col items-center gap-1 py-1">
                <span className="text-2xs font-medium text-[var(--color-text-muted)]">{day.d}</span>
                <span
                  className={
                    day.active
                      ? 'flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-sm font-semibold text-[color:var(--color-on-primary)]'
                      : 'flex h-7 w-7 items-center justify-center text-sm font-medium text-[color:var(--color-text-strong)]'
                  }
                >
                  {day.n}
                </span>
                <span className="flex h-1.5 items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: day.dots }).map((_, i) => (
                    <span
                      key={`${day.n}-${i}`}
                      className="h-1 w-1 rounded-full bg-[var(--color-primary)]"
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
          {/* sesiones del día */}
          {sessions.map((s) => (
            <div
              key={s.title}
              className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-soft)] bg-[var(--color-surface)] p-3"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                <Icon name={s.icon} size={18} />
              </span>
              <span className="flex flex-1 flex-col">
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {s.title}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">{s.detail}</span>
              </span>
              <span className="text-sm font-medium text-[var(--color-text-muted)]">{s.time}</span>
            </div>
          ))}
        </div>
      </div>
      {/* float-siku */}
      <FloatCard className="-bottom-5 left-2">
        <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]">
          <Icon name="zap" size={18} />
        </span>
        <span className="flex flex-col">
          <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            SIKU reorganizó tu semana
          </span>
          <span className="text-2xs text-[var(--color-text-muted)]">
            Carga equilibrada · hace 2 min
          </span>
        </span>
      </FloatCard>
    </MockShell>
  );
}

// ── Mockup: SIKU AI ──
function MockSiku() {
  const signals = [
    { label: 'Sueño', value: '6h 20m' },
    { label: 'Carga 7d', value: '+12% ↑' },
    { label: 'FC reposo', value: '52 ppm' },
  ];
  return (
    <MockShell>
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
        <ChromeBar
          title="SIKU AI"
          pill={
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-2xs font-medium text-[var(--color-text-muted)]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)]"
                aria-hidden="true"
              />
              En vivo
            </span>
          }
        />
        <div className="flex flex-col gap-4 p-5">
          {/* burbuja de mensaje */}
          <div className="flex gap-3">
            <span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]">
              <Icon name="zap" size={20} />
            </span>
            <p className="flex-1 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3.5 text-sm leading-snug text-[color:var(--color-text-strong)]">
              Tu fatiga está alta (TSB +18 bajando). Hoy mejor un rodaje suave en Z2 — ya ajusté tu
              plan.
            </p>
          </div>
          <span className="text-2xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
            Basado en tus datos
          </span>
          <div className="grid grid-cols-3 gap-2">
            {signals.map((sig) => (
              <div
                key={sig.label}
                className="flex flex-col gap-1 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-3"
              >
                <span className="text-2xs text-[var(--color-text-muted)]">{sig.label}</span>
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {sig.value}
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <span className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[color:var(--color-on-primary)]">
              Aplicar al plan
            </span>
            <span className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[color:var(--color-text-strong)]">
              Ver por qué
            </span>
          </div>
        </div>
      </div>
      {/* float-stat */}
      <FloatCard className="-bottom-6 right-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]">
          <Icon name="trending" size={18} />
        </span>
        <span className="flex flex-col">
          <span className="text-base font-bold text-[color:var(--color-text-strong)]">+5%</span>
          <span className="text-2xs text-[var(--color-text-muted)]">Forma prevista (7d)</span>
        </span>
      </FloatCard>
    </MockShell>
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
    <MockShell>
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
        <ChromeBar
          title="Rendimiento"
          pill={
            <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-2.5 py-1 text-2xs font-medium text-[var(--color-text-muted)]">
              6 sem
            </span>
          }
        />
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              Carga de entrenamiento
            </span>
            <span className="flex items-center gap-3 text-2xs text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]"
                  aria-hidden="true"
                />
                CTL
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                ATL
              </span>
            </span>
          </div>
          {/* gráfico estilizado (representación tokenizada) */}
          <div
            className="relative h-[140px] w-full overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 420 140"
              preserveAspectRatio="none"
              className="h-full w-full"
              role="presentation"
            >
              <title>Curvas de carga de entrenamiento</title>
              {[28, 60, 92, 118].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="420"
                  y2={y}
                  stroke="var(--color-border-soft)"
                  strokeWidth="1"
                />
              ))}
              <path
                d="M0,118 L70,108 L140,96 L210,78 L280,66 L350,50 L420,42 L420,140 L0,140 Z"
                fill="var(--color-accent)"
                opacity="0.5"
              />
              <path
                d="M0,118 L70,108 L140,96 L210,78 L280,66 L350,50 L420,42"
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2.5"
              />
              <path
                d="M0,124 L70,100 L140,110 L210,72 L280,84 L350,46 L420,56"
                fill="none"
                stroke="var(--color-text-muted)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <circle cx="420" cy="42" r="4.5" fill="var(--color-primary)" />
            </svg>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {kpis.map((k) => (
              <div key={k.label} className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5">
                  <span className="text-xl font-bold text-[color:var(--color-text-strong)]">
                    {k.value}
                  </span>
                  {k.tag ? (
                    <span className="rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-1.5 py-0.5 text-2xs font-medium text-[color:var(--color-primary-deep)]">
                      {k.tag}
                    </span>
                  ) : null}
                </span>
                <span className="text-2xs text-[var(--color-text-muted)]">{k.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* float-stat */}
      <FloatCard className="-bottom-6 left-1">
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]">
          <Icon name="trending" size={18} />
        </span>
        <span className="flex flex-col">
          <span className="text-base font-bold text-[color:var(--color-text-strong)]">Pico</span>
          <span className="text-2xs text-[var(--color-text-muted)]">Forma · en 12 días</span>
        </span>
      </FloatCard>
    </MockShell>
  );
}

const ROWS: { row: FeatureRow; media: React.ReactNode }[] = [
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
      <header className="flex w-full max-w-[820px] flex-col items-center gap-4">
        <Eyebrow>Todo en una plataforma</Eyebrow>
        <h2 className="text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Todo tu deporte, en un flujo.
        </h2>
        <p className="w-full max-w-[620px] text-center text-md leading-[26px] text-[var(--color-text)]">
          Planifica, entrena, analiza y comparte sin salir de TrainingView. Todo conectado por los
          mismos datos.
        </p>
      </header>

      {/* Filas alternas: texto ↔ mockup */}
      <div className="flex w-full max-w-[1184px] flex-col gap-24">
        {ROWS.map(({ row, media }, idx) => (
          <div
            key={row.title}
            className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 80}ms` }}
          >
            <div className={row.mediaRight ? 'lg:order-1' : 'lg:order-2'}>
              <FeatureCopy row={row} />
            </div>
            <div className={`flex justify-center ${row.mediaRight ? 'lg:order-2' : 'lg:order-1'}`}>
              {media}
            </div>
          </div>
        ))}
      </div>

      {/* Trio de mini-cards */}
      <div className="grid w-full max-w-[1184px] grid-cols-1 gap-6 md:grid-cols-3">
        {TRIO.map((card, idx) => (
          <article
            key={card.title}
            className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-7 motion-safe:tv-fade-up"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <span
              className="flex h-[52px] w-[52px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent)] text-[color:var(--color-primary-deep)]"
              aria-hidden="true"
            >
              <Icon name={card.iconName} size={24} />
            </span>
            <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
              {card.title}
            </h3>
            <p className="text-base leading-normal text-[var(--color-text)]">{card.body}</p>
            <Link
              href={ROUTES.auth.signUp()}
              className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors hover:text-[color:var(--color-primary)]"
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
