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
  { label: 'Precios', href: ROUTES.landing.pricing() },
  { label: 'Recursos', href: ROUTES.landing.blog() },
];

export function CarlesHero() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(/^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/, '') || '/';
  const isActive = (href: string) =>
    href === HOME_HREF ? path === HOME_HREF : path === href || path.startsWith(`${href}/`);

  return (
    <div className="relative w-full bg-white overflow-hidden pb-20">
      {/* 
        The shape:
        The dark blue hero block takes up the full width minus the top-left area which is white.
        To achieve this seamlessly, we can make the main dark blue block fill the whole area,
        and place a white "cutout" over the top left.
        Wait, if we put a white cutout over the top left, it's easier: 
        We just draw the white header with a rounded bottom-right corner OVER the dark blue background!
      */}

      {/* Main dark blue background (acts as the right side header + full hero body) */}
      <div className="absolute inset-0 bg-[#0a1e2f] z-0" />

      {/* Top Left White Header Cutout */}
      {/* It covers the left side, with a border-bottom-right-radius, and an inverse curve to connect to the right */}
      <div className="absolute top-0 left-0 w-full lg:w-[70%] h-[88px] bg-white rounded-br-[40px] z-10 hidden lg:block">
        {/* Inverse curve (fillet) to smooth the corner between the white header and the dark blue right section */}
        <div className="absolute top-0 -right-[40px] w-[40px] h-[40px]">
          <svg viewBox="0 0 40 40" className="w-full h-full fill-white">
            <path d="M40 0 H0 V40 C0 17.9086 17.9086 0 40 0 Z" />
          </svg>
        </div>
      </div>

      {/* Header Content */}
      <header className="relative z-20 flex h-[88px] w-full items-center justify-between px-6 md:px-12">
        {/* Left: Logo and Nav (Inside the white cutout on desktop, white on mobile too if we adjust) */}
        <div className="flex items-center">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
          >
            <BrandLockup />
          </Link>

          <nav className="hidden lg:flex items-center gap-[30px] ml-12">
            {NAV_LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative text-sm font-semibold transition-colors duration-150 ease-out ${
                    active ? 'text-black' : 'text-neutral-500 hover:text-black'
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Actions (Inside the dark blue area) */}
        <div className="flex items-center gap-4 lg:gap-6 lg:pl-10">
          <Link
            href={ROUTES.auth.login()}
            className="hidden sm:inline-flex text-sm font-semibold text-white/90 hover:text-white transition-colors"
          >
            Iniciar sesión
          </Link>
          <Link
            href={ROUTES.auth.signUp()}
            className="inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold uppercase text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-deep)]"
          >
            Empieza gratis
          </Link>
        </div>
      </header>

      {/* Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12 pt-16 pb-12 lg:pt-24 lg:pb-20">
        <div className="flex flex-col-reverse lg:flex-row items-center gap-16 lg:gap-8">
          {/* Left Side: Mockup */}
          <div className="w-full lg:w-5/12 flex justify-center lg:justify-start">
            <HeroMock />
          </div>

          {/* Right Side: Copy */}
          <div className="w-full lg:w-7/12 flex flex-col gap-6 items-start">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-olive)]/30 bg-[var(--color-olive)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-olive)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-olive)]" />
                Beta abierta · España
              </span>
              <span className="text-xs text-white/60">Acceso gratuito limitado</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-5xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-[72px]">
              EL PLAN QUE SE AJUSTA A TI.
              <br />
              CADA DÍA.
            </h1>

            <p className="max-w-[520px] text-lg leading-[1.6] text-white/80">
              SIKU AI analiza tu sueño, tu fatiga y tu historial para reescribir tu plan cada
              mañana. Sin configurar. Sin adivinar. Solo entrenar.
            </p>

            <div className="flex flex-col items-stretch gap-4 pt-4 sm:flex-row sm:items-center">
              <Link
                href={ROUTES.auth.signUp()}
                className="inline-flex items-center justify-center rounded-full bg-white px-8 py-4 text-md font-bold text-[#0a1e2f] transition-transform hover:scale-105"
              >
                Empieza gratis — 14 días
              </Link>
              <Link
                href={`${ROUTES.landing.contact()}?intent=demo`}
                className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-white/30 bg-transparent px-8 py-4 text-md font-semibold text-white transition-colors hover:border-white hover:bg-white/5"
              >
                Ver demo <span aria-hidden="true">→</span>
              </Link>
            </div>

            <p className="text-sm text-white/50">
              Sin tarjeta · Cancela cuando quieras · Configuración en 5 minutos
            </p>

            {/* Stats */}
            <div className="flex flex-wrap items-center gap-4 pt-6 border-t border-white/10 mt-2 w-full max-w-[500px]">
              <ul className="flex items-center">
                {AVATARS.map((initials, i) => (
                  <li
                    key={initials}
                    className="-mr-2.5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#0a1e2f] bg-white text-xs font-bold text-[#0a1e2f] last:mr-0"
                    style={{ zIndex: AVATARS.length - i }}
                  >
                    {initials}
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="flex items-center gap-0.5">
                    {VALORACION_ESTRELLAS.map((i) => (
                      <Icon
                        key={i}
                        name="star"
                        size={14}
                        className="fill-[var(--color-olive)] text-[var(--color-olive)]"
                      />
                    ))}
                  </span>
                  <span className="text-sm font-bold text-white">4,9</span>
                </div>
                <span className="text-xs text-white/60">
                  +12.000 atletas · 8 deportes · 2,4 M sesiones
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <span className="text-sm text-white/50">Conecta con</span>
              {INTEGRATIONS.map((it) => (
                <span
                  key={it.label}
                  className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"
                >
                  <Icon name={it.icon} size={16} className="text-white/80" />
                  <span className="text-xs font-semibold text-white/90">{it.label}</span>
                </span>
              ))}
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
      className="relative z-[1] w-full max-w-[460px] rounded-3xl border border-white/10 bg-white/10 backdrop-blur-md p-6 shadow-2xl"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-white">
          Esta semana
        </span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-[var(--color-olive)]/20 px-2.5 py-1 text-xs font-semibold text-[var(--color-olive)]">
            Semana 32
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white/80">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            CTL 82
          </span>
        </div>
      </div>

      <div className="mt-6 flex gap-1">
        {WEEK_DAYS.map((day) => (
          <div key={day.d} className="flex min-w-0 flex-1 flex-col items-center gap-2 py-1">
            <span className="text-[10px] font-bold tracking-wider text-white/50">{day.d}</span>
            {day.active ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-olive)] font-[family-name:var(--font-display)] text-sm font-bold text-[#0a1e2f]">
                {day.n}
              </span>
            ) : (
              <span className="flex h-8 items-center justify-center font-[family-name:var(--font-display)] text-sm font-semibold text-white/80">
                {day.n}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 h-px w-full bg-white/10" />

      <ul className="mt-6 flex flex-col gap-3">
        {EVENTS.map((ev) => (
          <li
            key={ev.title}
            className="flex items-center gap-4 rounded-xl bg-white/5 py-3 px-4 transition-colors hover:bg-white/10"
          >
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/10 text-white">
              <SportGlyph name={ev.glyph} size={22} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-bold text-white">{ev.title}</span>
              <span className="truncate text-xs font-medium text-white/60">{ev.detail}</span>
            </span>
            <span className="flex-none text-sm font-bold text-white/40">{ev.time}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-[var(--color-olive)]/10 px-4 py-3 border border-[var(--color-olive)]/20">
        <div className="flex items-center gap-3">
          <span className="text-[var(--color-olive)]">
            <Icon name="bot" size={18} />
          </span>
          <span className="text-xs font-semibold text-white/90">
            SIKU ajustó tu martes — dormiste poco
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-olive)]">
          hace 3 min
        </span>
      </div>
    </div>
  );
}
