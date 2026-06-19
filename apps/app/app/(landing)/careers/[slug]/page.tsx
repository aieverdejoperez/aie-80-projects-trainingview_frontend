import { JOBS } from '@/lib/data/company';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Briefcase, CalendarClock, MapPin, Wallet } from 'lucide-react';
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
      <section
        className="flex flex-col items-center bg-[var(--color-bg)] px-20 py-16"
        data-component-id="CMP-LND-JobHero"
      >
        <div className="flex w-[1280px] flex-col gap-4">
          <nav aria-label="Breadcrumb" className="text-xs text-[var(--color-text-muted)]">
            <Link href="/" className="hover:text-[color:var(--color-text-strong)]">
              Empresa
            </Link>
            <span aria-hidden="true"> › </span>
            <Link
              href={ROUTES.landing.careers()}
              className="hover:text-[color:var(--color-text-strong)]"
            >
              Carreras
            </Link>
            <span aria-hidden="true"> › </span>
            <span className="font-semibold text-[color:var(--color-text-strong)]">{job.title}</span>
          </nav>
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
            {job.areaLabel} · {job.locationLabel}
          </span>
          <h1 className="font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
            {job.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--color-text)]">
            <span className="flex items-center gap-1.5">
              <MapPin
                size={15}
                strokeWidth={1.9}
                aria-hidden="true"
                className="text-[var(--color-text-muted)]"
              />
              {job.locationLabel}
            </span>
            <span className="flex items-center gap-1.5">
              <Briefcase
                size={15}
                strokeWidth={1.9}
                aria-hidden="true"
                className="text-[var(--color-text-muted)]"
              />
              {job.type}
            </span>
            <span className="flex items-center gap-1.5">
              <Wallet
                size={15}
                strokeWidth={1.9}
                aria-hidden="true"
                className="text-[var(--color-text-muted)]"
              />
              {job.salary}
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarClock
                size={15}
                strokeWidth={1.9}
                aria-hidden="true"
                className="text-[var(--color-text-muted)]"
              />
              Inicio inmediato
            </span>
          </div>
        </div>
      </section>

      <section className="flex justify-center bg-[var(--color-surface)] px-20 py-16">
        <div className="flex w-[1280px] gap-16">
          <article className="flex w-[800px] flex-col gap-10">
            <div className="flex flex-col gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)]">
                Sobre el rol
              </h2>
              <p className="text-md leading-relaxed text-[var(--color-text)]">{job.description}</p>
            </div>

            <Section title="Qué harás" items={job.responsibilities} />
            <Section title="Qué buscamos" items={job.requirements} />
            <Section title="Qué ofrecemos" items={job.benefits} />
          </article>

          <aside
            className="sticky top-[88px] flex h-fit w-[416px] flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8"
            data-component-id="CMP-LND-JobApplyForm"
          >
            <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              Aplica al rol
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              Tarda menos de 5 minutos. Te respondemos en 7 días.
            </p>
            <a
              href={`mailto:carreras@trainingview.com?subject=Aplicación%20${encodeURIComponent(job.title)}`}
              className="flex h-[48px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              Enviar candidatura →
            </a>
            <p className="text-xs text-[var(--color-text-muted)]">
              Adjunta tu CV (PDF, máx. 5MB) y, opcionalmente, tu LinkedIn/GitHub.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[color:var(--color-text-strong)]">
        {title}
      </h2>
      <ul className="flex flex-col gap-2.5">
        {items.map((it) => (
          <li
            key={it}
            className="flex items-start gap-3 text-base leading-normal text-[var(--color-text)]"
          >
            <span
              className="mt-2 h-[6px] w-[6px] shrink-0 rounded-full bg-[var(--color-primary)]"
              aria-hidden="true"
            />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
