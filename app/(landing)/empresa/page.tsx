import Link from 'next/link';
import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { PILLARS, TEAM } from '@/lib/data/company';

// PAGE-R001.C015-empresa-about — réplica fiel del Figma 8454:62.

export const metadata = {
  title: 'TrainingView — Sobre nosotros',
  description: 'Construimos la plataforma deportiva que siempre quisimos usar. Conoce VERDEJO PEREZ AIE.',
};

export default function EmpresaPage() {
  return (
    <div data-page-id="PAGE-R001.C015-empresa-about" data-figma-frame="R001.C015">
      <TopBar />
      <main>
        <section
          className="flex h-[360px] flex-col items-center justify-center gap-[16px] bg-[#fbfbf9] px-[80px]"
          data-component-id="CMP-R001.C015-LND-EmpresaHero"
        >
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            Sobre nosotros
          </span>
          <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
            Construimos la plataforma deportiva que siempre quisimos usar.
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[#404040]">
            Somos VERDEJO PEREZ AIE. Una agrupación de profesionales del deporte y la tecnología
            que decidió arreglar la fragmentación del entrenamiento digital.
          </p>
        </section>

        <section className="flex flex-col items-center bg-white px-[80px] py-[80px]">
          <blockquote className="flex w-[880px] flex-col gap-[16px]">
            <p className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-[1.4] text-[#1e3575]">
              «El deportista actual vive fragmentado entre apps que no se hablan. Una para
              registrar, otra para planificar, un Excel del entrenador, un WhatsApp del equipo.
              Decidimos eliminar esa fragmentación.»
            </p>
            <footer className="text-[13px] text-[#737373]">— Marti Verdejo, founder & CEO</footer>
          </blockquote>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-[#fbfbf9] px-[80px] py-[80px]">
          <header className="flex flex-col items-center gap-[12px]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0d9488]">
              Tres pilares
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-[36px] font-bold text-[#1e3575]">
              Nuestra arquitectura de valor
            </h2>
          </header>
          <div className="grid grid-cols-3 gap-[24px]">
            {PILLARS.map((p) => (
              <article
                key={p.title}
                className="flex h-[360px] w-[410px] flex-col gap-[16px] rounded-[16px] border border-[#e5e5e5] bg-white p-[32px]"
                data-component-id="CMP-LND-PillarCard"
              >
                <span className="text-[48px]" aria-hidden="true">
                  {p.emoji}
                </span>
                <h3 className="text-[20px] font-bold text-[#1e3575]">{p.title}</h3>
                <p className="text-[14px] leading-[1.55] text-[#404040]">{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-[40px] bg-white px-[80px] py-[80px]">
          <header className="flex flex-col items-center gap-[12px]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0d9488]">
              Equipo
            </span>
            <h2 className="text-center font-[family-name:var(--font-display)] text-[36px] font-bold text-[#1e3575]">
              Quién está detrás
            </h2>
          </header>
          <div className="grid grid-cols-4 gap-[24px]">
            {TEAM.map((m) => (
              <article
                key={m.initials}
                className="flex w-[280px] flex-col items-center gap-[12px] rounded-[16px] border border-[#e5e5e5] bg-white p-[24px] text-center"
                data-component-id="CMP-LND-TeamCard"
              >
                <span
                  className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-[#1e3575] text-[28px] font-bold text-white"
                  aria-hidden="true"
                >
                  {m.initials}
                </span>
                <h3 className="text-[16px] font-bold text-[#1e3575]">{m.name}</h3>
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0d9488]">
                  {m.role}
                </p>
                <p className="text-[13px] leading-[1.5] text-[#404040]">{m.bio}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-[20px] bg-[#fbfbf9] px-[80px] py-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[#1e3575]">
            ¿Quieres unirte al equipo?
          </h2>
          <div className="flex items-center gap-[12px]">
            <Link
              href="/empresa/carreras"
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              Ver vacantes
            </Link>
            <Link
              href="/contact"
              className="flex h-[52px] w-[200px] items-center justify-center rounded-[8px] border-[1.5px] border-[#1e3575] bg-white text-[15px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              Contacta
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
