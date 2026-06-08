// CMP-R001.C001-LND-Challenges — réplica fiel del Figma "Sec-Retos" (node 11245:318).
// h=535 · header centrado (eyebrow + H2 display) + card ancha 1184×265 (surface-muted, border,
// rounded, p-32) en 2 columnas: izquierda (chip lima 48×48 + H3 24px + desc + link "Ver retos
// activos →") · derecha (mock-card surface 440×180 con header + progress track lima + valor +
// avatares + conteo). Responsive: 1 col en móvil, 2 cols en lg. Solo tokens.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon } from '@/shared/ui';

const PARTICIPANTS = ['AS', 'JM', 'CL'];

export function Challenges() {
  return (
    <section
      className="flex flex-col items-center gap-16 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="retos"
      data-component-id="CMP-R001.C001-LND-Challenges"
      data-figma-node="11245:318"
    >
      <header className="flex w-full max-w-[1184px] flex-col items-center gap-3 text-center">
        <span className="text-2xs font-bold uppercase tracking-[0.12em] text-[var(--color-text-faint)]">
          Retos &amp; Comunidad
        </span>
        <h2 className="w-full font-[family-name:var(--font-display)] text-5xl font-bold leading-[46px] text-[color:var(--color-text-strong)]">
          Entrena acompañado. Compite. Mejora.
        </h2>
      </header>

      <div className="grid w-full max-w-[1184px] grid-cols-1 items-center gap-10 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-8 lg:grid-cols-[1fr_440px]">
        {/* Columna izquierda */}
        <div className="flex flex-col gap-4">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent-soft)]"
            aria-hidden="true"
          >
            <Icon name="trophy" size={24} className="text-[color:var(--color-text-strong)]" />
          </span>
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            Reta, compite, sube en la clasificación.
          </h3>
          <p className="max-w-[644px] text-base leading-relaxed text-[var(--color-text-muted)]">
            Retos colectivos, medallas que se desbloquean y clasificaciones semanales. La motivación
            que necesitas para no fallar ni un día.
          </p>
          <Link
            href={ROUTES.auth.signUp()}
            className="inline-flex w-fit items-center gap-1 rounded-[var(--radius-md)] text-base font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:text-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Ver retos activos <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Columna derecha — mock card */}
        <div className="flex w-full flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] shadow-[var(--shadow-md)] lg:w-[440px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold text-[color:var(--color-text-strong)]">
              Reto: 100 km en Marzo
            </span>
            <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] px-2.5 py-1 text-3xs font-bold uppercase tracking-wide text-[var(--color-primary-deep)]">
              En curso
            </span>
          </div>

          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]"
            role="progressbar"
            aria-valuenow={72}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso del reto: 72 de 100 km"
          >
            <div
              className="h-full rounded-full bg-[var(--color-primary)]"
              style={{ width: '72%' }}
            />
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              72 / 100 km
            </span>
            <span className="text-sm font-medium text-[var(--color-text-muted)]">72%</span>
          </div>

          <div className="flex items-center gap-3">
            <ul className="flex items-center" aria-hidden="true">
              {PARTICIPANTS.map((initials, idx) => (
                <li
                  key={initials}
                  className="-ml-2.5 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-text-faint)] text-3xs font-bold text-[color:var(--color-surface)] first:ml-0"
                  style={{ zIndex: PARTICIPANTS.length - idx }}
                >
                  {initials}
                </li>
              ))}
            </ul>
            <span className="text-sm text-[var(--color-text-muted)]">
              +124 atletas participando
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
