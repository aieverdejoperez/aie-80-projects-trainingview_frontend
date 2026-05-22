// CMP-R001.C001-LND-SocialProof — réplica fiel del Figma 8454:6 / 8458:89.
// h=120 · bg-[var(--color-surface)] · py-32 px-80 · gap-20 · centered.
// "Conecta con tu ecosistema deportivo · 8 deportes soportados" + 6 logos uppercase 16px bold #a3a3a3.

const PARTNERS = ['GARMIN', 'STRAVA', 'APPLE HEALTH', 'ZWIFT', 'STRIPE', 'ELITECHIP'];

export function SocialProof() {
  return (
    <section
      className="flex h-[120px] flex-col items-center gap-[20px] bg-[var(--color-surface)] px-[80px] py-[32px]"
      data-component-id="CMP-R001.C001-LND-SocialProof"
      data-figma-node="8458:89"
      aria-label="Integraciones del ecosistema"
    >
      <p className="text-[13px] font-medium text-[var(--color-text-muted)]">
        Conecta con tu ecosistema deportivo · 8 deportes soportados
      </p>
      <ul className="flex h-[40px] w-[1280px] items-center justify-center gap-[60px]">
        {PARTNERS.map((p) => (
          <li key={p} className="text-[16px] font-bold text-[var(--color-text-faint)]">
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}
