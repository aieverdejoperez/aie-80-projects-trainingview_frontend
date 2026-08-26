import { DEPORTISTAS_BETA } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, SectionShell } from '@/shared/ui';

// CMP-R001.C001-LND-FinalCTA — Figma 13960:8920 (Sec-CTA).
// Actualizado: urgencia de beta, risk reversal prominente, CTA diferenciados.

const GUARANTEES = [
  '14 días Premium gratis',
  'Sin tarjeta de crédito',
  'Cancela en 1 clic',
  'Tus datos, siempre tuyos',
];

export function FinalCta() {
  return (
    <SectionShell
      className="bg-[var(--color-surface-muted)]"
      data-component-id="CMP-R001.C001-LND-FinalCTA"
      data-figma-node="13960:8920"
    >
      <div className="flex w-full max-w-[720px] flex-col items-center gap-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-olive)] bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-on-primary)]">
          <span
            className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-primary)]"
            aria-hidden="true"
          />
          Beta abierta — plazas limitadas
        </span>

        <h2 className="font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-[1.06] tracking-[-0.88px] text-[color:var(--color-text-strong)]">
          Tu próxima temporada
          <br />
          empieza hoy.
        </h2>

        <p className="max-w-[540px] text-lg leading-[1.55] text-[var(--color-text-muted)]">
          Únete a {DEPORTISTAS_BETA} atletas que ya entrenan con IA. Configura tu primera semana en
          5 minutos — SIKU analiza tu historial y te genera un plan real, no genérico.
        </p>

        <div className="flex w-full flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={ROUTES.auth.signUp()}
            className="flex h-12 w-full max-w-[300px] items-center justify-center rounded-full bg-[var(--color-primary)] px-[26px] text-md font-semibold text-[var(--color-on-primary)] transition-[filter] duration-150 ease-out hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-deep)] sm:w-auto"
          >
            Empieza gratis — 14 días Premium
          </Link>
          <Link
            href={`${ROUTES.landing.contact()}?intent=sales`}
            className="flex h-12 w-full max-w-[280px] items-center justify-center rounded-full border-[1.5px] border-[var(--color-text-strong)] px-[26px] text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-text-strong)] sm:w-auto"
          >
            Hablar con ventas
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {GUARANTEES.map((g) => (
            <span
              key={g}
              className="flex items-center gap-1.5 text-sm text-[var(--color-text-faint)]"
            >
              <Icon name="check" size={13} className="text-[var(--color-olive)]" />
              {g}
            </span>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}
