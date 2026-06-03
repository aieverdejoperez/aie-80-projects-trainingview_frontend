import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { JOBS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { notFound } from 'next/navigation';

// PAGE-R001.C017-carreras-detail — réplica fiel del Figma 8454:70.

export function generateStaticParams() {
  return JOBS.map((j) => ({ slug: j.slug }));
}

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = JOBS.find((j) => j.slug === slug);
  if (!job) notFound();

  return (
    <div data-page-id="PAGE-R001.C017-carreras-detail" data-figma-frame="R001.C017">
      <TopBar />
      <main>
        <section
          className="flex flex-col items-center bg-[var(--color-bg)] px-[80px] py-[64px]"
          data-component-id="CMP-LND-JobHero"
        >
          <div className="flex w-[1280px] flex-col gap-[16px]">
            <nav aria-label="Breadcrumb" className="text-[12px] text-[var(--color-text-muted)]">
              <Link href="/" className="hover:text-[var(--color-primary)]">
                Empresa
              </Link>
              <span aria-hidden="true"> › </span>
              <Link href={ROUTES.landing.careers()} className="hover:text-[var(--color-primary)]">
                Carreras
              </Link>
              <span aria-hidden="true"> › </span>
              <span className="font-semibold text-[var(--color-primary)]">{job.title}</span>
            </nav>
            <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-training)]">
              {job.areaLabel} · {job.locationLabel}
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-[40px] font-bold leading-[1.15] text-[var(--color-primary)]">
              {job.title}
            </h1>
            <div className="flex items-center gap-[16px] text-[13px] text-[var(--color-text)]">
              <span>📍 {job.locationLabel}</span>
              <span>💼 {job.type}</span>
              <span>💰 {job.salary}</span>
              <span>📅 Inicio inmediato</span>
            </div>
          </div>
        </section>

        <section className="flex justify-center bg-[var(--color-surface)] px-[80px] py-[64px]">
          <div className="flex w-[1280px] gap-[64px]">
            <article className="flex w-[800px] flex-col gap-[40px]">
              <div className="flex flex-col gap-[12px]">
                <h2 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-[var(--color-primary)]">
                  Sobre el rol
                </h2>
                <p className="text-[15px] leading-[1.6] text-[var(--color-text)]">
                  {job.description}
                </p>
              </div>

              <Section title="Qué harás" items={job.responsibilities} />
              <Section title="Qué buscamos" items={job.requirements} />
              <Section title="Qué ofrecemos" items={job.benefits} />
            </article>

            <aside
              className="sticky top-[88px] flex h-fit w-[416px] flex-col gap-[16px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[32px]"
              data-component-id="CMP-LND-JobApplyForm"
            >
              <h3 className="font-[family-name:var(--font-display)] text-[20px] font-bold text-[var(--color-primary)]">
                Aplica al rol
              </h3>
              <p className="text-[13px] text-[var(--color-text-muted)]">
                Tarda menos de 5 minutos. Te respondemos en 7 días.
              </p>
              <a
                href={`mailto:carreras@trainingview.com?subject=Aplicación%20${encodeURIComponent(job.title)}`}
                className="flex h-[48px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              >
                Enviar candidatura →
              </a>
              <p className="text-[12px] text-[var(--color-text-muted)]">
                Adjunta tu CV (PDF, máx. 5MB) y, opcionalmente, tu LinkedIn/GitHub.
              </p>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-[12px]">
      <h2 className="font-[family-name:var(--font-display)] text-[24px] font-bold text-[var(--color-primary)]">
        {title}
      </h2>
      <ul className="flex flex-col gap-[10px]">
        {items.map((it) => (
          <li
            key={it}
            className="flex items-start gap-[12px] text-[14px] leading-[1.55] text-[var(--color-text)]"
          >
            <span
              className="mt-[8px] h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
