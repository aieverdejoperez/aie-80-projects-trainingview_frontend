'use client';

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { BrandLockup } from '@/shared/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

// CMP-R001.C001-LND-TopBar — barra superior de la landing (Figma Navbar 15740:9399).
//
// EN MÓVIL NO HABÍA NAVEGACIÓN. NINGUNA.
//
// El `<nav>` era `hidden … lg:flex`, y no existía botón de menú por ningún lado. Por
// debajo de 1024 px, «Producto», «Funciones», «Precios» y «Recursos» eran INALCANZABLES:
// no estaban ocultos tras un botón, es que no se renderizaban. Y «Iniciar sesión» además
// era `hidden sm:inline-flex`, así que en un Huawei P30 (360 px) la barra entera se
// quedaba en el logotipo y un botón de registro.
//
// Se añade un menú desplegable con los cuatro enlaces y el acceso, con lo que un menú
// tiene que traer y casi nunca trae:
//   · `aria-expanded` + `aria-controls` sobre el botón, y el panel con `id` real.
//   · Escape lo cierra y devuelve el foco al botón.
//   · Un clic fuera lo cierra.
//   · Se cierra solo al cambiar de ruta — si no, navegas y el panel se queda encima.
//   · El scroll del cuerpo se bloquea mientras está abierto, para que el dedo no arrastre
//     la página por detrás del panel.
//
// EL HEADER SE VUELVE `fixed` MIENTRAS EL MENÚ ESTÁ ABIERTO, Y NO ES UN CAPRICHO.
//
// Bloquear el scroll con `overflow: hidden` en el cuerpo cambia el contenedor de scroll, y
// entonces el `position: sticky` del header PIERDE SU ANCLA y vuelve a su sitio en el
// flujo. Medido: con `scrollY = 600` y el menú cerrado el header está en `top = 0`; al
// abrirlo saltaba a `top = -600`, o sea se iba de la pantalla y el panel se quedaba
// flotando solo.
//
// La salida es hacerlo `fixed` mientras está abierto, con un separador de su misma altura
// que ocupa el hueco que deja al salir del flujo, para que el contenido no se desplace.
// Es CSS puro y determinista.
//
// Se descartó bloquear el scroll con listeners de `wheel` y `touchmove`: no cubren el
// teclado (AvPág, Espacio), ni el arrastre de la barra, ni el scroll programático, y en
// iOS un `touchmove` no pasivo se pelea con el rebote elástico. Combatir una regla de CSS
// con lógica imperativa es comprarse una regresión que solo sale en un iPhone.

/**
 * Alto del header. Lo usan tres sitios que TIENEN que coincidir: el `min-h` de la propia
 * barra, el separador que ocupa su hueco cuando pasa a `fixed`, y el `top` del panel.
 * Escrito una vez para que no puedan divergir.
 */
const ALTO_BARRA = 63;

const HOME_HREF = ROUTES.landing.home();

const NAV_LINKS = [
  { label: 'Producto', href: HOME_HREF },
  { label: 'Funciones', href: ROUTES.landing.features() },
  { label: 'Precios', href: ROUTES.landing.pricing() },
  { label: 'Recursos', href: ROUTES.landing.blog() },
];

// Quita el prefijo de locale (/es, /en…) para comparar con los hrefs sin locale.
const LOCALE_PREFIX = /^\/(?:es|en|ca|fr|de|it|pt)(?=\/|$)/;

export function TopBar() {
  const rawPath = usePathname() ?? '/';
  const path = rawPath.replace(LOCALE_PREFIX, '') || '/';
  const [abierto, setAbierto] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const botonRef = useRef<HTMLButtonElement | null>(null);

  const isActive = (href: string) =>
    href === HOME_HREF ? path === HOME_HREF : path === href || path.startsWith(`${href}/`);

  // La landing de monitorización va en oscuro y la barra tiene que acompañarla. La ruta
  // sale del registro, no escrita a mano: es el SSoT (routing-002) y el guard B9 la exige.
  const isMonitoring = path === ROUTES.landing.monitoringLanding();

  // Al navegar, el panel se cierra. Sin esto te quedas con el menú encima de la página
  // nueva, que es el fallo clásico de los menús montados a mano.
  // biome-ignore lint/correctness/useExhaustiveDependencies: el efecto reacciona al
  // CAMBIO DE RUTA, no al estado del panel; incluir `abierto` lo dispararía al abrirlo.
  useEffect(() => {
    setAbierto(false);
  }, [rawPath]);

  // Escape cierra, un toque fuera cierra, y el scroll del cuerpo se bloquea mientras
  // está abierto.
  //
  // El cierre por toque fuera escucha en el DOCUMENTO y no en un velo con `z-index`. Se
  // probó primero con velo y falló de verdad en el test de gestos: el banner de cookies
  // está por encima, así que tocar la mitad inferior de la pantalla daba en el banner y
  // el menú se quedaba abierto. Con un velo siempre hay algo que puede ganarle la capa;
  // preguntando `contains()` no hay carrera de z-index que perder.
  useEffect(() => {
    if (!abierto) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false);
        botonRef.current?.focus();
      }
    };
    const alTocar = (e: PointerEvent) => {
      const t = e.target as Node | null;
      if (!t) return;
      if (panelRef.current?.contains(t)) return;
      if (botonRef.current?.contains(t)) return;
      setAbierto(false);
    };
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', alPulsar);
    document.addEventListener('pointerdown', alTocar, true);
    return () => {
      document.removeEventListener('keydown', alPulsar);
      document.removeEventListener('pointerdown', alTocar, true);
      document.body.style.overflow = overflowPrevio;
    };
  }, [abierto]);

  const colorEnlace = (activo: boolean) => {
    if (isMonitoring) {
      return activo ? 'font-semibold text-white' : 'font-medium text-neutral-400 hover:text-white';
    }
    return activo
      ? 'font-semibold text-[color:var(--color-text-strong)]'
      : 'font-medium text-[var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]';
  };

  return (
    <>
      <header
        className={`top-0 z-40 flex min-h-[63px] items-center justify-between border-b px-5 py-4 sm:px-6 sm:py-5 md:px-12 lg:px-12 ${
          abierto ? 'fixed inset-x-0' : 'sticky'
        } ${
          isMonitoring
            ? 'border-white/10 bg-[#171717]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
        }`}
        data-component-id="CMP-R001.C001-LND-TopBar"
        data-figma-node="15740:9399"
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
          aria-label="TrainingView, ir a inicio"
        >
          <BrandLockup tone={isMonitoring ? 'inverse' : undefined} />
        </Link>

        <nav
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-[30px] lg:flex"
          aria-label="Principal"
        >
          {NAV_LINKS.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`relative text-md transition-colors duration-150 ease-out ${colorEnlace(active)}`}
              >
                {l.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1.5 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-[var(--color-primary)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4 md:gap-[18px]">
          <Link
            href={ROUTES.auth.login()}
            className={`hidden text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:inline-flex ${
              isMonitoring
                ? 'text-white hover:text-gray-300'
                : 'text-[color:var(--color-text-strong)] hover:text-[var(--color-olive)]'
            }`}
          >
            Iniciar sesión
          </Link>
          <Link
            href={ROUTES.auth.signUp()}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-[var(--color-primary)] px-3.5 py-2.5 text-2xs font-bold uppercase text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 active:translate-y-0 sm:px-[18px] sm:py-[11px] sm:text-sm"
          >
            Empieza gratis
          </Link>

          <button
            ref={botonRef}
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls={panelId}
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            data-component-id="CMP-LND-TopBarBurger"
            className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 lg:hidden ${
              isMonitoring
                ? 'text-white hover:bg-white/10'
                : 'text-[color:var(--color-text-strong)] hover:bg-[var(--color-surface-muted)]'
            }`}
          >
            <Icon name={abierto ? 'x' : 'menu'} size={22} strokeWidth={2} />
          </button>
        </div>
      </header>

      {/* El header sale del flujo al pasar a `fixed`: este separador ocupa su hueco para
          que el contenido de debajo no dé un salto de 63 px. */}
      {abierto && <div aria-hidden="true" style={{ height: ALTO_BARRA }} className="lg:hidden" />}

      {/* Velo puramente visual: separa el panel del contenido. No captura toques —de
          eso se encarga el listener de documento, que no depende de la capa. */}
      {abierto && (
        <div
          aria-hidden="true"
          style={{ top: ALTO_BARRA }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-[var(--color-text-strong)]/25 lg:hidden"
        />
      )}

      <nav
        ref={panelRef}
        id={panelId}
        aria-label="Principal"
        hidden={!abierto}
        data-component-id="CMP-LND-TopBarMobileMenu"
        style={{ top: ALTO_BARRA }}
        className={`fixed inset-x-0 z-40 flex flex-col gap-1 border-b px-4 pb-5 pt-3 shadow-[var(--shadow-lg)] lg:hidden ${
          isMonitoring
            ? 'border-white/10 bg-[#171717]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
        }`}
      >
        {NAV_LINKS.map((l) => {
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? 'page' : undefined}
              onClick={() => setAbierto(false)}
              className={`flex items-center justify-between rounded-[var(--radius-lg)] px-4 py-3.5 text-base transition-colors duration-150 ease-out ${
                active
                  ? 'bg-[var(--color-accent)]/25 font-semibold text-[color:var(--color-text-strong)]'
                  : 'font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
              }`}
            >
              {l.label}
              <Icon name="chevron-right" size={16} className="text-[var(--color-text-faint)]" />
            </Link>
          );
        })}

        <Link
          href={ROUTES.auth.login()}
          onClick={() => setAbierto(false)}
          className="mt-2 flex h-12 items-center justify-center rounded-full border-[1.5px] border-[var(--color-text-strong)] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-surface-muted)] sm:hidden"
        >
          Iniciar sesión
        </Link>
      </nav>
    </>
  );
}
