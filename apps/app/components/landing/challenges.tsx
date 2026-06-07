// CMP-R001.C001-LND-Challenges — sección "Retos & Comunidad" de la landing.
// Mismo lenguaje visual que Features: layout centrado, eyebrow chip + H2 display + subhead,
// card con tratamiento de features.tsx (border + bg-surface + rounded-xl + p-8). Solo tokens.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

const PARTICIPANTS = ['AM', 'JC', 'LP', 'RS'];

export function Challenges() {
  return (
    <section
      className="flex flex-col items-center gap-16 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="retos"
      data-component-id="CMP-R001.C001-LND-Challenges"
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold text-[var(--color-primary-deep)]">
          RETOS &amp; COMUNIDAD
        </span>
        <h2 className="w-full max-w-[880px] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Reta, compite, sube en la clasificación.
        </h2>
        <p className="w-full max-w-[720px] text-center text-md leading-[26px] text-[var(--color-text)]">
          Únete a retos mensuales, compite con la comunidad y mantén la motivación.
        </p>
      </header>

      <article className="flex w-full max-w-[640px] flex-col gap-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
            Reto: 100 km en Marzo
          </h3>
          <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold text-[var(--color-primary-deep)]">
            EN CURSO
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]"
            role="progressbar"
            aria-valuenow={72}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso del reto"
          >
            <div
              className="h-full rounded-full bg-[var(--color-primary)]"
              style={{ width: '72%' }}
            />
          </div>
          <span className="text-sm font-medium text-[var(--color-text)]">72 / 100 km</span>
        </div>

        <div className="flex items-center gap-3">
          <ul className="flex items-center" aria-hidden="true">
            {PARTICIPANTS.map((initials, idx) => (
              <li
                key={initials}
                className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-accent)] text-2xs font-bold text-[var(--color-primary-deep)] first:ml-0"
                style={{ zIndex: PARTICIPANTS.length - idx }}
              >
                {initials}
              </li>
            ))}
          </ul>
          <span className="text-sm text-[var(--color-text)]">+124 atletas participando</span>
        </div>

        <Link
          href={ROUTES.auth.signUp()}
          className="inline-flex w-fit items-center gap-1 rounded-[var(--radius-md)] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
        >
          Ver retos activos <span aria-hidden="true">→</span>
        </Link>
      </article>
    </section>
  );
}
