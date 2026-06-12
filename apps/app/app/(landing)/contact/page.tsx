import { ContactChannelGlyph } from '@/components/marketing/contact-channel-glyph';
import { ContactForm } from '@/components/marketing/contact-form';
import { CONTACT_CHANNELS } from '@/lib/data/contact';

// PAGE-R001.C005-contact-default — réplica fiel del Figma 8454:22.
// Hero + body 2 cols (Form 640 + Sidebar 456 channel cards).

export const metadata = {
  title: 'TrainingView — Contacto',
  description:
    'Comercial, demos, partners, prensa, soporte: te respondemos en menos de 24h laborables.',
};

export default function ContactPage() {
  return (
    <div data-page-id="PAGE-R001.C005-contact-default" data-figma-frame="R001.C005">
      <ContactHero />
      <section
        className="flex justify-center bg-[var(--color-surface)] px-4 py-10 lg:px-20 lg:py-16"
        data-component-id="CMP-R001.C005-LND-ContactBody"
      >
        <div className="flex w-full max-w-[1280px] flex-col gap-10 lg:flex-row lg:gap-[144px]">
          <ContactForm />
          <aside
            className="flex w-full flex-col gap-6 lg:w-[456px]"
            aria-label="Canales de contacto"
          >
            {CONTACT_CHANNELS.map((c) => (
              <a
                key={c.email}
                href={c.href}
                className="flex h-[108px] items-start gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-[0_8px_24px_0_rgba(26,38,77,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                data-component-id="CMP-R001.C005-LND-ContactChannelCard"
              >
                <span
                  className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[color:var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  <ContactChannelGlyph name={c.icon} />
                </span>
                <span className="flex flex-1 flex-col gap-1">
                  <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {c.title}
                  </span>
                  <span className="text-sm text-[color:var(--color-text-strong)]">{c.email}</span>
                  <span className="text-2xs text-[var(--color-text-muted)]">{c.helper}</span>
                </span>
              </a>
            ))}
          </aside>
        </div>
      </section>
    </div>
  );
}

function ContactHero() {
  return (
    <section
      className="flex min-h-[260px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-4 py-12 lg:h-[300px] lg:px-20 lg:py-0"
      data-component-id="CMP-R001.C005-LND-ContactHero"
      data-figma-node="8460:18"
    >
      <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
        Contacto
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
        Estamos aquí para ayudarte
      </h1>
      <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
        Comercial, demos, partners, prensa, soporte: cuéntanos qué necesitas y te respondemos en
        menos de 24h laborables.
      </p>
    </section>
  );
}
