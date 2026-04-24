import Link from 'next/link';

// CMP-R001.C001-LND-Footer — public footer with 4 columns.

const COLUMNS = [
  {
    title: 'Producto',
    links: [
      { label: 'Features', href: '/#producto' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Deportes', href: '/#deportes' },
      { label: 'SIKU AI', href: '/siku' },
      { label: 'Train-Link', href: '/train-link' },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { label: 'Sobre nosotros', href: '/empresa' },
      { label: 'Carreras', href: '/carreras' },
      { label: 'Casos de éxito', href: '/casos' },
      { label: 'Prensa', href: '/press' },
      { label: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Soporte',
    links: [
      { label: 'Centro de ayuda', href: '/soporte' },
      { label: 'Contacto', href: '/contact' },
      { label: 'Estado del servicio', href: 'https://status.trainingview.dev' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacidad', href: '/legal/privacy' },
      { label: 'Términos', href: '/legal/terms' },
      { label: 'Cookies', href: '/legal/cookies' },
      { label: 'Aviso legal', href: '/legal/notice' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-[rgb(10,14,28)] py-16 text-white">
      <div className="mx-auto grid max-w-[1280px] grid-cols-[1.2fr_repeat(4,1fr)] gap-10 px-14">
        <div>
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-[12px] font-bold text-white">
              TV
            </span>
            <span className="font-[family-name:var(--font-display)] text-[18px] leading-none">
              TrainingView
            </span>
          </div>
          <p className="mb-5 max-w-[240px] text-[12.5px] leading-[1.5] text-white/70">
            Plataforma deportiva integral. España · VERDEJO PEREZ AIE.
          </p>
          <div className="flex gap-2">
            {['X', 'IG', 'IN', 'YT'].map((s) => (
              <span
                key={s}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-white/10 text-[11px] font-semibold transition hover:bg-white/20"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
              {col.title}
            </h4>
            <ul className="flex flex-col gap-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-[13px] text-white/80 transition hover:text-white"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-12 flex max-w-[1280px] items-center justify-between border-t border-white/10 px-14 pt-8 text-[11.5px] text-white/60">
        <span>© 2026 VERDEJO PEREZ AIE. Todos los derechos reservados.</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[rgb(15,184,130)]" />
          Todos los servicios operativos
        </span>
      </div>
    </footer>
  );
}
