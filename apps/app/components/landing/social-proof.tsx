// CMP-R001.C001-LND-SocialProof — réplica fiel del Figma 8454:6 / 8458:89.
// h=120 · bg-[var(--color-surface)] · py-32 px-80 · gap-20 · centered.
// "Conecta con tu ecosistema deportivo · 8 deportes soportados" + 6 logos uppercase 16px bold #a3a3a3.

const PARTNERS = ['GARMIN', 'STRAVA', 'APPLE HEALTH', 'ZWIFT', 'STRIPE', 'ELITECHIP'];

export function SocialProof() {
  return (
    <section
      className="flex min-h-[120px] flex-col items-center gap-5 bg-[var(--color-surface)] px-6 py-8 md:px-12 lg:px-20"
      data-component-id="CMP-R001.C001-LND-SocialProof"
      data-figma-node="8458:89"
      aria-label="Integraciones del ecosistema"
    >
      <p className="text-center text-sm font-medium text-[var(--color-text-muted)]">
        Conecta con tu ecosistema deportivo · 8 deportes soportados
      </p>
      <ul className="flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-x-[60px] gap-y-4">
        {PARTNERS.map((p) => (
          <li key={p} className="text-md font-bold text-[var(--color-text-faint)]">
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}
