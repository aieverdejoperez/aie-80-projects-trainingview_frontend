'use client';

import { useState } from 'react';
import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { PRESS_ASSETS, PRESS_BOILERPLATE, QUICK_FACTS } from '@/lib/data/company';

// PAGE-R001.C022-press-kit — réplica fiel del Figma 8455:18.

export default function PressPage() {
  const [copied, setCopied] = useState(false);

  async function copyBoilerplate() {
    try {
      await navigator.clipboard.writeText(PRESS_BOILERPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div data-page-id="PAGE-R001.C022-press-kit" data-figma-frame="R001.C022">
      <TopBar />
      <main>
        <section className="flex h-[300px] flex-col items-center justify-center gap-[16px] bg-[#fbfbf9] px-[80px]">
          <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
            Press kit
          </span>
          <h1 className="text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
            Recursos para periodistas y partners
          </h1>
          <p className="max-w-[80ch] text-center text-[15px] text-[#404040]">
            Logo pack, screenshots HD, fact sheet, biografías y guía de marca.
          </p>
        </section>

        <section className="flex justify-center bg-white px-[80px] py-[40px]">
          <ul className="grid w-[1280px] grid-cols-4 gap-[24px]">
            {QUICK_FACTS.map((f) => (
              <li
                key={f.title}
                className="flex flex-col gap-[6px] rounded-[12px] border border-[#e5e5e5] bg-white p-[24px]"
                data-component-id="CMP-LND-QuickFactCard"
              >
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
                  {f.title}
                </span>
                <span className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[#1e3575]">
                  {f.value}
                </span>
                <span className="text-[12px] text-[#737373]">{f.sub}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-center gap-[24px] bg-[#fbfbf9] px-[80px] py-[80px]">
          <h2 className="text-center font-[family-name:var(--font-display)] text-[32px] font-bold text-[#1e3575]">
            Recursos descargables
          </h2>
          <ul className="flex w-[1280px] flex-col gap-[12px]">
            {PRESS_ASSETS.map((a) => (
              <li
                key={a.title}
                className="flex items-center justify-between gap-[24px] rounded-[12px] border border-[#e5e5e5] bg-white p-[20px]"
                data-component-id="CMP-LND-PressAssetRow"
              >
                <div className="flex items-start gap-[16px]">
                  <span className="text-[28px]" aria-hidden="true">{a.emoji}</span>
                  <div className="flex flex-col gap-[2px]">
                    <span className="text-[15px] font-bold text-[#1e3575]">{a.title}</span>
                    <span className="text-[12px] text-[#737373]">{a.desc}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="flex h-[36px] w-[140px] items-center justify-center rounded-[8px] border-[1.5px] border-[#1e3575] bg-white text-[12px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
                  onClick={() => alert('Descarga signed URL pendiente — POST /api/v1/press/assets/[id]')}
                >
                  ↓ Descargar
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex justify-center bg-white px-[80px] py-[80px]">
          <div className="flex w-[1080px] flex-col gap-[20px]" data-component-id="CMP-LND-BoilerplateBlock">
            <h2 className="font-[family-name:var(--font-display)] text-[28px] font-bold text-[#1e3575]">
              Boilerplate corporativo
            </h2>
            <p className="rounded-[12px] border border-[#e5e5e5] bg-[#fbfbf9] p-[40px] text-[14px] leading-[1.7] text-[#404040]">
              {PRESS_BOILERPLATE}
            </p>
            <button
              type="button"
              onClick={copyBoilerplate}
              className="flex h-[40px] w-[180px] items-center justify-center rounded-[8px] border-[1.5px] border-[#1e3575] bg-white text-[12px] font-semibold text-[#1e3575] transition-colors duration-150 ease-out hover:bg-[#1e3575]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
            >
              {copied ? '✓ Copiado al portapapeles' : '📋 Copiar texto'}
            </button>
          </div>
        </section>

        <section className="flex h-[180px] flex-col items-center justify-center gap-[12px] bg-[#fbfbf9] px-[80px]">
          <h3 className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[#1e3575]">
            Contacto prensa
          </h3>
          <p className="text-[13px] text-[#404040]">
            prensa@trainingview.com · Respuesta &lt;24h laborables
          </p>
          <a
            href="mailto:prensa@trainingview.com"
            className="flex h-[44px] w-[180px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[13px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
          >
            Enviar email
          </a>
        </section>
      </main>
      <Footer />
    </div>
  );
}
