'use client';

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup, Icon, type IconName, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { usePathname } from 'next/navigation';

const VALORACION_ESTRELLAS = [0, 1, 2, 3, 4];
const INTEGRATIONS: { label: string; icon: IconName }[] = [
  { label: 'Garmin', icon: 'device' },
  { label: 'Strava', icon: 'monitor' },
  { label: 'Stripe', icon: 'pay' },
  { label: 'Apple Health', icon: 'heart' },
];
const AVATARS = ['MG', 'CL', 'LM'];

const WEEK_DAYS = [
  { d: 'LUN', n: '12' },
  { d: 'MAR', n: '13' },
  { d: 'MIÉ', n: '14' },
  { d: 'JUE', n: '15' },
  { d: 'VIE', n: '16', active: true },
  { d: 'SÁB', n: '17' },
  { d: 'DOM', n: '18' },
];

const EVENTS: {
  glyph: SportGlyphName;
  title: string;
  detail: string;
  time: string;
}[] = [
  {
    glyph: 'swimming',
    title: 'Natación',
    detail: '1.500 m · técnica Z2',
    time: '07:00',
  },
  {
    glyph: 'strength',
    title: 'Fuerza',
    detail: '5 series · 45 min',
    time: '18:00',
  },
  {
    glyph: 'running',
    title: 'Tirada larga',
    detail: '18 km · FC 145 ppm',
    time: '09:00',
  },
];

const HOME_HREF = ROUTES.landing.home();
const NAV_LINKS = [
  { label: 'Producto', href: HOME_HREF },
  { label: 'Funciones', href: ROUTES.landing.features() },
  { label: 'For Athletes', href: '#athletes' },
  { label: 'For Coaches', href: '#coaches' },
  { label: 'Precios', href: ROUTES.landing.pricing() },
  { label: 'Recursos', href: ROUTES.landing.blog() },
];

export function CarlesHero() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(/^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/, '') || '/';

  const isActive = (href: string) =>
    href === HOME_HREF ? path === HOME_HREF : path === href || path.startsWith(`${href}/`);

  return (
    <div className="relative w-full overflow-hidden bg-[var(--color-surface)] p-4 font-sans pb-12 lg:p-6 lg:pb-12">
      {/* HEADER */}
      <header className="relative z-20 flex h-[80px] w-full items-center justify-between">
        {/* Left: Logo */}
        <div className="flex h-full w-[280px] items-center px-4 lg:w-[320px] lg:px-8 xl:w-[360px]">
          <Link
            href="/"
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            <BrandLockup />
          </Link>
        </div>

        {/* Center: Nav */}
        <nav className="hidden flex-1 items-center justify-center gap-4 lg:flex xl:gap-8">
          {NAV_LINKS.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.label}
                href={l.href}
                className={`text-[13px] font-bold uppercase tracking-wider transition-colors duration-150 ease-out ${
                  active ? 'text-black' : 'text-neutral-500 hover:text-black'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Actions (sits over the brown extension) */}
        <div className="flex h-full w-[280px] items-center justify-end px-4 lg:w-[320px] lg:px-8 xl:w-[360px]">
          <Link
            href={ROUTES.auth.login()}
            className="hidden rounded-full border border-white/30 px-5 py-2.5 text-xs font-bold uppercase text-white transition-colors hover:bg-white/10 sm:inline-flex lg:text-sm"
          >
            Iniciar sesión
          </Link>
          <Link
            href={ROUTES.auth.signUp()}
            className="ml-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f97316] text-white transition-transform hover:scale-105 lg:ml-4 lg:h-11 lg:w-11"
          >
            <span aria-hidden="true" className="rotate-[-45deg]">
              <Icon name="arrowRight" size={20} />
            </span>
          </Link>
        </div>
      </header>

      {/* MAIN BROWN HERO CARD */}
      <div className="relative mt-4 w-full rounded-[40px] bg-[#3b2621] shadow-2xl lg:rounded-tr-none">
        {/* RIGHT EXTENSION (The step up) */}
        <div className="absolute -top-[96px] right-0 hidden h-[96px] w-[280px] rounded-tr-[40px] bg-[#3b2621] lg:block lg:w-[320px] xl:w-[360px]">
          {/* PERFECT S-CURVE TRANSITION */}
          <svg
            viewBox="0 0 120 96"
            className="absolute bottom-0 -left-[119.5px] h-[96px] w-[120px] fill-[#3b2621]"
          >
            <path d="M0 96 C 60 96, 60 0, 120 0 L 120 96 Z" />
          </svg>
        </div>

        {/* HERO CONTENT */}
        <div className="relative z-10 mx-auto flex w-full flex-col lg:flex-row items-stretch justify-between p-8 lg:p-16 gap-12 lg:gap-8">
          {/* Left Column: Stats & Trust */}
          <div className="flex w-full lg:w-[25%] flex-col items-center lg:items-start justify-center gap-12 border-r-0 lg:border-r border-white/10 lg:pr-8">
            <div className="flex flex-col items-center lg:items-start gap-4">
              <div className="flex -space-x-3">
                {AVATARS.map((initials, i) => (
                  <div
                    key={initials}
                    className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#3b2621] bg-white text-sm font-bold text-[#3b2621]"
                    style={{ zIndex: AVATARS.length - i }}
                  >
                    {initials}
                  </div>
                ))}
              </div>
              <div className="text-center lg:text-left">
                <p className="text-sm font-bold text-white uppercase tracking-wider">
                  Únete a nosotros
                </p>
                <p className="text-xs text-white/60 mt-1">+12.000 atletas en beta</p>
              </div>
            </div>

            <div className="flex flex-col items-center lg:items-start gap-4">
              <div className="flex items-center gap-1 text-[#f97316]">
                {VALORACION_ESTRELLAS.map((i) => (
                  <Icon key={i} name="star" size={20} className="fill-current" />
                ))}
              </div>
              <div className="text-center lg:text-left">
                <p className="text-sm font-bold text-white uppercase tracking-wider">
                  Valoración 4.9
                </p>
                <p className="text-xs text-white/60 mt-1">2.4M sesiones registradas</p>
              </div>
            </div>

            <div className="flex flex-col items-center lg:items-start gap-4">
              <p className="text-sm font-bold text-white uppercase tracking-wider">Conecta con</p>
              <div className="flex flex-wrap justify-center lg:justify-start gap-2">
                {INTEGRATIONS.map((it) => (
                  <span
                    key={it.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white"
                    title={it.label}
                  >
                    <Icon name={it.icon} size={18} />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Middle Column: Mockup */}
          <div className="flex w-full lg:w-[35%] items-center justify-center">
            <HeroMock />
          </div>

          {/* Right Column: Copy */}
          <div className="flex w-full lg:w-[40%] flex-col justify-center gap-6 lg:pl-8">
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
              <span className="h-2 w-2 rounded-full bg-[#f97316]" />
              Elevate your sports
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-5xl font-extrabold leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-[80px] uppercase">
              El plan <br />
              que se ajusta <br />a ti.
            </h1>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center justify-between border-t border-white/20 pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white">
                  <Icon name="mail" size={18} />
                </div>
                <span className="text-sm font-bold uppercase tracking-wider text-white">
                  Let's get moving
                </span>
              </div>
              <p className="max-w-[200px] text-xs font-medium text-white/70 leading-relaxed uppercase tracking-wider">
                SIKU AI analiza tu fatiga para reescribir tu plan cada mañana.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroMock() {
  return (
    <div
      className="relative z-[1] w-full max-w-[340px] rounded-3xl bg-[#f5d96a] p-6 shadow-2xl rotate-[-2deg] transition-transform hover:rotate-0"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <span className="font-[family-name:var(--font-display)] text-lg font-black uppercase text-[#3b2621]">
          Esta semana
        </span>
        <span className="inline-flex items-center rounded-full bg-[#3b2621] px-3 py-1 text-xs font-bold text-white">
          CTL 82
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {EVENTS.map((ev) => (
          <div key={ev.title} className="flex items-center gap-3 rounded-2xl bg-white/40 p-3">
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#3b2621] text-white">
              <SportGlyph name={ev.glyph} size={24} />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-bold uppercase text-[#3b2621]">{ev.title}</span>
              <span className="text-xs font-bold text-[#3b2621]/70">{ev.time}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-2xl bg-[#3b2621] p-4">
        <span className="text-[#f5d96a] mt-0.5">
          <Icon name="bot" size={20} />
        </span>
        <span className="text-xs font-bold uppercase leading-snug text-white">
          SIKU ajustó tu martes
          <br />
          dormiste poco
        </span>
      </div>
    </div>
  );
}
