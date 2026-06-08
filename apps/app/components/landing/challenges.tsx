// CMP-R001.C001-LND-Challenges — réplica fiel del Figma "Sec-Retos" (node 11245:318).
// figma-frame: 11245:318
// Layout Figma: section px-48 py-80, gap-36, fondo bg. Header centrado (eyebrow 13px/track-2px +
// H2 display 38px/track--0.76). Card ancha (surface-muted, border, rounded, p-32, gap-36) en 2
// columnas: izquierda (chip lima 48×48 radius-12 + H3 26px/line-1.15/track--0.52 + desc 16px/line-1.6
// + link "Ver retos activos →" 14px) · derecha (mock card surface 440px, radius, p-22, gap-16,
// shadow: header 16px + pill "EN CURSO" lima + progress track lima al 72% + valor 20px + avatares
// 30px + conteo 13px). Responsive: 1 col móvil, 2 cols lg. Solo tokens; lima translúcido vía
// color-mix sobre --color-primary; radios al token más cercano (--radius-xl, sin token 24/18px).

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon } from '@/shared/ui';

const PARTICIPANTS = ['AS', 'JM', 'CL'];
const PROGRESS_PCT = 72;

export function Challenges() {
  return (
    <section
      className="flex flex-col items-center gap-9 bg-[var(--color-bg)] px-6 py-20 md:px-12 lg:px-20"
      id="retos"
      data-component-id="CMP-R001.C001-LND-Challenges"
      data-figma-node="11245:318"
    >
      <header className="flex w-full max-w-[1184px] flex-col items-center gap-3 text-center">
        <span className="text-[13px] font-semibold uppercase leading-none tracking-[2px] text-[var(--color-text-faint)]">
          Retos &amp; Comunidad
        </span>
        <h2 className="w-full font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-tight tracking-[-0.76px] text-[color:var(--color-text-strong)]">
          Entrena acompañado. Compite. Mejora.
        </h2>
      </header>

      <div className="grid w-full max-w-[1184px] grid-cols-1 items-center gap-9 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-8 lg:grid-cols-[1fr_440px]">
        {/* Columna izquierda */}
        <div className="flex flex-col gap-[18px]">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[color-mix(in_oklch,var(--color-primary)_18%,transparent)]"
            aria-hidden="true"
          >
            <Icon name="trophy" size={24} className="text-[color:var(--color-text-strong)]" />
          </span>
          <h3 className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-[1.15] tracking-[-0.52px] text-[color:var(--color-text-strong)]">
            Reta, compite, sube en la clasificación.
          </h3>
          <p className="text-base leading-[1.6] text-[var(--color-text-muted)]">
            Retos colectivos, medallas que se desbloquean y clasificaciones semanales. La motivación
            que necesitas para no fallar ni un día.
          </p>
          <Link
            href={ROUTES.auth.signUp()}
            className="inline-flex w-fit items-center gap-1 rounded-[var(--radius-md)] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:text-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Ver retos activos <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Columna derecha — mock card */}
        <div className="flex w-full flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] shadow-[var(--shadow-lg)] lg:w-[440px]">
          <div className="flex items-center justify-between gap-3">
            <span className="font-[family-name:var(--font-display)] text-base font-semibold text-[color:var(--color-text-strong)]">
              Reto: 100 km en Marzo
            </span>
            <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklch,var(--color-primary)_20%,transparent)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[1px] text-[var(--color-primary-deep)]">
              En curso
            </span>
          </div>

          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]"
            role="progressbar"
            aria-valuenow={PROGRESS_PCT}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso del reto: 72 de 100 km"
          >
            <div
              className="h-full rounded-full bg-[var(--color-primary)]"
              style={{ width: `${PROGRESS_PCT}%` }}
            />
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <span className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[color:var(--color-text-strong)]">
              72 / 100 km
            </span>
            <span className="text-sm font-semibold text-[var(--color-text-muted)]">72%</span>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <ul className="flex items-center" aria-hidden="true">
              {PARTICIPANTS.map((initials, idx) => (
                <li
                  key={initials}
                  className="-ml-2.5 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-text-strong)] text-[10px] font-semibold text-[color:var(--color-surface)] first:ml-0"
                  style={{ zIndex: PARTICIPANTS.length - idx }}
                >
                  {initials}
                </li>
              ))}
            </ul>
            <span className="text-[13px] text-[var(--color-text-muted)]">
              +124 atletas participando
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
