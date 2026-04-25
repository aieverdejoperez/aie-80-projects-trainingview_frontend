// CMP-R001.C001-LND-SocialProof — integrations strip (Garmin, Strava, Apple Health, Zwift, Stripe, Elitechip).

const PARTNERS = [
  { name: 'Garmin', tracking: '0.18em' },
  { name: 'Strava', tracking: '0.16em' },
  { name: 'Apple Health', tracking: '0.14em' },
  { name: 'Zwift', tracking: '0.18em' },
  { name: 'Stripe', tracking: '0.16em' },
  { name: 'Elitechip', tracking: '0.14em' },
];

export function SocialProof() {
  return (
    <section
      className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/60 py-10"
      data-component-id="CMP-R001.C001-LND-SocialProof"
      aria-label="Integraciones del ecosistema"
    >
      <div className="mx-auto max-w-[1280px] px-14">
        <p className="text-center font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-text-faint)]">
          Conecta con tu ecosistema · 6 integraciones nativas en MVP
        </p>
        <ul className="mt-6 grid grid-cols-6 items-center gap-6">
          {PARTNERS.map((p) => (
            <li
              key={p.name}
              className="flex items-center justify-center text-center font-[family-name:var(--font-display)] text-[15px] font-bold uppercase text-[color:var(--color-text-muted)] opacity-80 transition-opacity duration-200 ease-out hover:opacity-100"
              style={{ letterSpacing: p.tracking }}
            >
              {p.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
