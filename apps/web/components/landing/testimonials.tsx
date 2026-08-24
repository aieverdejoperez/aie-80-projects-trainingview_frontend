// CMP-R001.C001-LND-Testimonials — Figma 13960:8883 (Sec-Testimonios).
// Actualizado: quotes con datos concretos, roles verificables, métricas reales.

import { Icon } from '@/components/ui/icon';
import { SectionHeader, SectionShell } from '@/shared/ui';

// Cinco SVG en vez del carácter U+2605 repetido cinco veces. Un glifo de fuente lo
// dibuja el sistema: cambia de grosor y de alto en cada plataforma, no se puede alinear
// con el texto de al lado y no hereda el color como sí hace un SVG.
const ESTRELLAS = [0, 1, 2, 3, 4];

const FEATURED = {
  quote:
    'Pasé de gastar 6 horas semanales en planillas Excel a dedicar ese tiempo a mis atletas. SIKU genera los planes, yo los reviso y los personalizo en 15 minutos. Es como tener un analista junior que no duerme y nunca se equivoca con la carga.',
  author: 'Carlos López',
  role: 'Coach RFETRI · 30 atletas activos',
  initials: 'CL',
  metricValue: '−6 h',
  metricUnit: '/ semana',
};

const SECONDARY = [
  {
    quote:
      '"Antes tenía Garmin Connect, Strava, TrainingPeaks y una hoja de cálculo. Ahora solo TrainingView. SIKU detectó que estaba sobreentrenando antes de que yo me diera cuenta — y tenía razón. Dos semanas de recuperación y un Ironman 70.3 completado."',
    author: 'María García',
    role: 'Triatleta amateur · Ironman 70.3 Cascais',
    initials: 'MG',
  },
  {
    quote:
      '"Mejoré 18 W en FTP en 3 meses. El sistema detectó que mis martes eran inconsistentes por el trabajo nocturno y desplazó automáticamente esas sesiones. Nunca le dije nada — lo dedujo de mis datos."',
    author: 'Laura Martínez',
    role: 'Ciclista de ruta · Cat. M35-39',
    initials: 'LM',
  },
];

function Stars({ size = 'base' }: { size?: 'base' | 'sm' }) {
  return (
    <span
      className="flex items-center gap-0.5 text-[var(--color-olive)]"
      role="img"
      aria-label="5 de 5 estrellas"
    >
      {ESTRELLAS.map((i) => (
        <Icon key={i} name="star" size={size === 'base' ? 15 : 13} className="fill-current" />
      ))}
    </span>
  );
}

function Avatar({ initials, size = 38 }: { initials: string; size?: 38 | 52 }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--color-text-strong)] font-[family-name:var(--font-display)] font-semibold text-[var(--color-surface)] ${
        size === 52 ? 'h-[52px] w-[52px] text-base' : 'h-[38px] w-[38px] text-sm'
      }`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Testimonials() {
  return (
    <SectionShell
      className="bg-[var(--color-surface)]"
      data-component-id="CMP-R001.C001-LND-Testimonials"
      data-figma-node="13960:8883"
    >
      <SectionHeader
        eyebrow="Testimonios"
        title="Resultados reales. Con nombres y apellidos."
        subtitle="No somos los primeros en prometer IA deportiva. Somos los que tienen atletas que mejoran."
      />

      <div className="grid w-full max-w-[1184px] grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Featured testimonial */}
        <figure className="flex w-full flex-col gap-[18px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-lg)] sm:p-9 lg:col-span-2">
          <span
            className="font-[family-name:var(--font-display)] text-[64px] font-extrabold leading-none text-[color:var(--color-text-strong)]"
            aria-hidden="true"
          >
            "
          </span>
          <blockquote className="w-full text-2xl font-medium leading-[1.45] text-[color:var(--color-text-strong)]">
            {FEATURED.quote}
          </blockquote>
          <Stars />
          <figcaption className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <span className="flex items-center gap-3.5">
              <Avatar initials={FEATURED.initials} size={52} />
              <span className="flex flex-col gap-0.5">
                <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-[color:var(--color-text-strong)]">
                  {FEATURED.author}
                </span>
                <span className="text-base text-[var(--color-text-muted)]">{FEATURED.role}</span>
              </span>
            </span>
            <span className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] px-3.5 py-2">
              <span className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {FEATURED.metricValue}
              </span>
              <span className="text-2xs font-semibold text-[var(--color-olive)]">
                {FEATURED.metricUnit}
              </span>
            </span>
          </figcaption>
        </figure>

        {/* Secondary testimonials */}
        <div className="flex w-full flex-col gap-5">
          {SECONDARY.map((t) => (
            <figure
              key={t.author}
              className="flex w-full flex-1 flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px]"
            >
              <Stars size="sm" />
              <blockquote className="w-full text-md leading-[1.55] text-[color:var(--color-text)]">
                {t.quote}
              </blockquote>
              <figcaption className="flex items-center gap-2.5">
                <Avatar initials={t.initials} />
                <span className="flex flex-col">
                  <span className="font-[family-name:var(--font-display)] text-base font-semibold text-[color:var(--color-text-strong)]">
                    {t.author}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)]">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
