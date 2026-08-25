// Global Vitest setup — loaded before every test file.
// Configures @testing-library/react matchers + cleans up the DOM between tests.

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect } from 'vitest';
import * as matchers from 'vitest-axe/matchers';

expect.extend(matchers);

import { clearAdapters } from '@/shared/analytics';

// jsdom no implementa ResizeObserver. Radix (`@radix-ui/react-popover` vía
// `react-use-size`) lo usa para medir el trigger en cuanto se monta un Popover —
// ningún test anterior había abierto uno, así que este hueco no se había notado:
// `ReferenceError: ResizeObserver is not defined` en cualquier click que abra un
// `Popover.Root` (EditPopover, PopoverContent, menús de acciones…).
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    // Los tres métodos existen para que Radix pueda llamarlos; medir de verdad no tiene
    // sentido en jsdom, donde todo mide 0.
    observe() {
      /* jsdom no mide */
    }
    unobserve() {
      /* jsdom no mide */
    }
    disconnect() {
      /* jsdom no mide */
    }
  };
}

// jsdom tampoco implementa `window.matchMedia`, y desde el PR #323 la app lo llama en
// el arranque: `lib/telemetry/device-tracker.ts:55` (`detectIsStandalone`) pregunta por
// `(display-mode: standalone)` para saber si corre como PWA instalada. Ese módulo lo
// importan `components/nav/avatar-menu.tsx`, `components/pwa-install-prompt.tsx` y los
// componentes de notificaciones, así que el fallo NO se limitaba a los tests de
// telemetría: reventaba en el import de cualquier test que montase la barra de
// navegación, el editor de sesión, el planificador semanal o el onboarding.
//
// Devuelve `matches: false`, que es la respuesta correcta para un test: la suite no
// corre dentro de una PWA instalada ni con `prefers-reduced-motion`. Un test que
// necesite lo contrario lo sobrescribe él mismo con `vi.spyOn(window, 'matchMedia')`.
//
// Se implementan también `addListener`/`removeListener`, obsoletos pero todavía usados
// por librerías que no han migrado a `addEventListener`.
if (typeof globalThis.matchMedia === 'undefined') {
  globalThis.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    // Obsoletos, pero todavía los llaman librerías sin migrar. No hay nada que registrar:
    // la consulta nunca cambia dentro de un test.
    addListener: () => {
      /* la media query no cambia en un test */
    },
    removeListener: () => {
      /* la media query no cambia en un test */
    },
    addEventListener: () => {
      /* la media query no cambia en un test */
    },
    removeEventListener: () => {
      /* la media query no cambia en un test */
    },
    dispatchEvent: () => false,
  })) as unknown as typeof globalThis.matchMedia;
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  // Reset the analytics adapter list so tests do not leak emissions into each
  // other. Tests that want to assert tracking register a spy adapter via
  // registerAdapter from @/shared/analytics.
  clearAdapters();
});
