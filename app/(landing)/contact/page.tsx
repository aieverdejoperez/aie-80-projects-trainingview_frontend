import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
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
      <TopBar />
      <main>
        <ContactHero />
        <section
          className="flex justify-center bg-[var(--color-surface)] px-[80px] py-[64px]"
          data-component-id="CMP-R001.C005-LND-ContactBody"
        >
          <div className="flex w-[1280px] gap-[144px]">
            <ContactForm />
            <aside className="flex w-[456px] flex-col gap-[24px]" aria-label="Canales de contacto">
              {CONTACT_CHANNELS.map((c) => (
                <a
                  key={c.email}
                  href={c.href}
                  className="flex h-[108px] items-start gap-[16px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[20px] transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-[0_8px_24px_0_rgba(26,38,77,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
                  data-component-id="CMP-R001.C005-LND-ContactChannelCard"
                >
                  <span
                    className="flex h-[48px] w-[48px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] text-[24px]"
                    aria-hidden="true"
                  >
                    {c.icon}
                  </span>
                  <span className="flex flex-1 flex-col gap-[4px]">
                    <span className="text-[13px] font-bold text-[var(--color-primary)]">
                      {c.title}
                    </span>
                    <span className="text-[13px] text-[var(--color-primary)]">{c.email}</span>
                    <span className="text-[11px] text-[var(--color-text-muted)]">{c.helper}</span>
                  </span>
                </a>
              ))}
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function ContactHero() {
  return (
    <section
      className="flex h-[300px] flex-col items-center justify-center gap-[16px] bg-[var(--color-bg)] px-[80px]"
      data-component-id="CMP-R001.C005-LND-ContactHero"
      data-figma-node="8460:18"
    >
      <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
        Contacto
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
        Estamos aquí para ayudarte
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
        Comercial, demos, partners, prensa, soporte: cuéntanos qué necesitas y te respondemos en
        menos de 24h laborables.
      </p>
    </section>
  );
}
