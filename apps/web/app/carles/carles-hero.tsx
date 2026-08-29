'use client';

import { TopBar } from '@/components/landing/top-bar';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup, Icon, type IconName, SportGlyph, type SportGlyphName } from '@/shared/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const VALORACION_ESTRELLAS = [0, 1, 2, 3, 4];
const INTEGRATIONS: { label: string; icon: IconName }[] = [
  { label: 'Garmin', icon: 'device' },
  { label: 'Strava', icon: 'monitor' },
  { label: 'Stripe', icon: 'pay' },
  { label: 'Apple Health', icon: 'heart' },
];
const AVATARS = ['MG', 'CL', 'LM'];

const HOME_HREF = ROUTES.landing.home();
const NAV_LINKS = [
  { label: 'Producto', href: HOME_HREF },
  { label: 'Funciones', href: ROUTES.landing.features() },
  { label: 'For Athletes', href: '#athletes' },
  { label: 'For Coaches', href: '#coaches' },
  { label: 'Precios', href: ROUTES.landing.pricing() },
  { label: 'Recursos', href: ROUTES.landing.blog() },
];

const SPORT_STATES = [
  {
    glyph: 'swimming' as SportGlyphName,
    title: 'Natación',
    time: '07:00',
    color: '#1800D1',
    tag: 'Domina el agua',
    heading: 'Fluidez\ny técnica\nen el agua.',
    subheading: 'SIKU AI ajusta tus series según tu fatiga para que nades mejor.',
  },
  {
    glyph: 'strength' as SportGlyphName,
    title: 'Fuerza',
    time: '18:00',
    color: '#3b2621',
    tag: 'Elevate your sports',
    heading: 'El plan\nque se ajusta\na ti.',
    subheading: 'SIKU AI analiza tu fatiga para reescribir tu plan cada mañana.',
  },
  {
    glyph: 'running' as SportGlyphName,
    title: 'Tirada larga',
    time: '09:00',
    color: '#f97316',
    tag: 'Rompe tus marcas',
    heading: 'Suma\nkilómetros\nsin lesiones.',
    subheading: 'SIKU AI controla tu carga para que llegues fresco al día de la carrera.',
  },
];

export function CarlesHero() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(/^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/, '') || '/';

  const isActive = (href: string) =>
    href === HOME_HREF ? path === HOME_HREF : path === href || path.startsWith(`${href}/`);

  const [activeIndex, setActiveIndex] = useState(1); // 1 = Fuerza (brown) by default
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 150);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SPORT_STATES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const activeState = SPORT_STATES[activeIndex]!;

  return (
    <div className="relative w-full overflow-hidden bg-[var(--color-surface)] p-4 font-sans pb-12 lg:p-6 lg:pb-12">
      {/* FLOATING STICKY HEADER */}
      <div
        className={`fixed inset-x-0 top-0 z-[100] transition-transform duration-500 ease-in-out ${
          isScrolled ? 'translate-y-0 shadow-md' : '-translate-y-full'
        }`}
      >
        <TopBar />
      </div>

      {/* HEADER */}
      <header className="relative z-20 flex h-[80px] w-full items-center justify-between">
        {/* Left: Logo */}
        <div className="flex h-full items-center pl-3 pr-2 sm:w-[280px] sm:px-4 lg:w-[320px] lg:px-8 xl:w-[360px]">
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

        {/* Right: Actions (sits over the dynamic extension) */}
        <div className="flex h-full w-[190px] items-center justify-end gap-2.5 px-3 sm:w-[240px] sm:gap-4 sm:px-4 lg:w-[320px] lg:px-8 xl:w-[360px]">
          <Link
            href={ROUTES.auth.signUp()}
            className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:text-white/80 sm:text-[13px]"
          >
            Regístrate
          </Link>
          <Link
            href={ROUTES.auth.login()}
            className="whitespace-nowrap rounded-full border border-white/30 px-3 py-1.5 text-[10px] font-bold uppercase text-white transition-colors hover:bg-white/10 sm:px-5 sm:py-2.5 sm:text-xs lg:text-sm"
          >
            Iniciar sesión
          </Link>
        </div>
      </header>

      {/* MAIN DYNAMIC HERO CARD */}
      <div
        className="relative mt-4 w-full rounded-[40px] rounded-tr-none shadow-2xl transition-colors duration-700 ease-in-out"
        style={{ backgroundColor: activeState.color }}
      >
        {/* RIGHT EXTENSION (The step up) */}
        <div
          className="absolute -top-[96px] right-0 h-[96px] w-[190px] rounded-tr-[40px] sm:w-[240px] lg:w-[320px] xl:w-[360px] transition-colors duration-700 ease-in-out"
          style={{ backgroundColor: activeState.color }}
        >
          {/* PERFECT S-CURVE TRANSITION */}
          <svg
            viewBox="0 0 120 96"
            className="absolute bottom-0 -left-[39.5px] h-[96px] w-[40px] sm:-left-[79.5px] sm:w-[80px] lg:-left-[119.5px] lg:w-[120px] transition-colors duration-700 ease-in-out"
            preserveAspectRatio="none"
            style={{ fill: activeState.color }}
          >
            <path d="M0 96 C 60 96, 60 0, 120 0 L 120 96 Z" />
          </svg>
        </div>

        {/* HERO CONTENT */}
        <div className="relative z-10 mx-auto flex w-full flex-col lg:flex-row items-stretch justify-between px-6 pt-2 pb-8 sm:p-8 lg:p-16 gap-8 sm:gap-12 lg:gap-8">
          {/* Left Column: Stats & Trust */}
          <div className="flex w-full lg:w-[25%] flex-col items-center lg:items-start justify-center gap-8 sm:gap-12 border-r-0 lg:border-r border-white/10 lg:pr-8">
            <div className="flex flex-col items-center lg:items-start gap-4">
              <div className="flex -space-x-3">
                {AVATARS.map((initials, i) => (
                  <div
                    key={initials}
                    className="flex h-12 w-12 items-center justify-center rounded-full border-2 bg-white text-sm font-bold transition-colors duration-700 ease-in-out"
                    style={{
                      zIndex: AVATARS.length - i,
                      borderColor: activeState.color,
                      color: activeState.color,
                    }}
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
            <HeroMock activeIndex={activeIndex} onSelectIndex={setActiveIndex} />
          </div>

          {/* Right Column: Copy */}
          <div className="flex w-full lg:w-[40%] flex-col justify-center gap-6 lg:pl-8">
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
              <span
                className="h-2 w-2 rounded-full transition-colors duration-700 ease-in-out"
                style={{
                  backgroundColor: activeState.color === '#f97316' ? '#fff' : '#f97316',
                }}
              />
              {activeState.tag}
            </div>

            <h1
              key={activeIndex}
              className="font-[family-name:var(--font-display)] text-5xl font-extrabold leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-[80px] uppercase whitespace-pre-line animate-in fade-in slide-in-from-bottom-2 duration-700"
            >
              {activeState.heading}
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
              <p
                key={`${activeIndex}-sub`}
                className="max-w-[200px] text-xs font-medium text-white/70 leading-relaxed uppercase tracking-wider animate-in fade-in duration-700"
              >
                {activeState.subheading}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroMock({
  activeIndex,
  onSelectIndex,
}: { activeIndex: number; onSelectIndex: (i: number) => void }) {
  const activeState = SPORT_STATES[activeIndex]!;

  const [currentDate, setCurrentDate] = useState('HOY');
  useEffect(() => {
    setCurrentDate(
      new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
        .format(new Date())
        .toUpperCase()
        .replace('.', ''),
    );
  }, []);

  return (
    <div className="relative z-[1] w-full max-w-[340px] rounded-3xl bg-[#f5d96a] p-6 shadow-2xl rotate-[-2deg] transition-transform hover:rotate-0">
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <span className="font-[family-name:var(--font-display)] text-lg font-black uppercase text-[#3b2621]">
          Esta semana
        </span>
        <span className="inline-flex items-center rounded-full bg-[#3b2621] px-3 py-1 text-xs font-bold text-white">
          {currentDate}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3">
        {SPORT_STATES.map((ev, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={ev.title}
              onClick={() => onSelectIndex(i)}
              className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-all duration-300 ${
                isActive
                  ? 'bg-white shadow-sm ring-1 ring-black/5'
                  : 'bg-white/40 hover:bg-white/60'
              }`}
            >
              <span
                className={`flex h-12 w-12 flex-none items-center justify-center rounded-xl text-white transition-all duration-500 ${!isActive ? 'opacity-70 saturate-50' : 'opacity-100 saturate-100'}`}
                style={{ backgroundColor: ev.color }}
              >
                <SportGlyph name={ev.glyph} size={24} />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-bold uppercase text-[#3b2621]">{ev.title}</span>
                <span className="text-xs font-bold text-[#3b2621]/70">{ev.time}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="mt-4 flex items-start gap-3 rounded-2xl p-4 transition-colors duration-700 ease-in-out"
        style={{ backgroundColor: activeState.color }}
      >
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
