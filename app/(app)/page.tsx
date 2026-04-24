// PAGE-R07-home-default — default entry point (feedback_dev_auth_ux.md Rule 1).
// Real R07 Dashboard will land in Fase 2 (migración del bundle trainingview-app/).

export default function HomePage() {
  return (
    <main
      className="mx-auto max-w-5xl px-10 py-12"
      data-page-id="PAGE-R07-home-default"
      data-figma-frame="R07"
    >
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
        <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-1 text-[color:var(--color-primary)]">
          PAGE-R07-home-default
        </span>
      </p>
      <h1
        className="mb-3 font-[family-name:var(--font-display)] text-5xl font-normal tracking-[-0.025em] text-[color:var(--color-text-strong)]"
      >
        Inicio de TrainingView
      </h1>
      <p className="max-w-[640px] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
        Frame placeholder. En Fase 2 se migrará el bundle{' '}
        <code className="font-mono text-[13px]">trainingview-app/</code> (R06 Shell + R07 Dashboard)
        a este layout.
      </p>
      <p className="mt-8 inline-flex items-center gap-2 rounded bg-[color:var(--color-training-soft,rgb(230,248,240))] px-3 py-1 text-[11px] font-semibold tracking-[0.02em] text-[rgb(6,95,70)]">
        ✓ Mock auth activo — sesión simulada
      </p>
    </main>
  );
}
