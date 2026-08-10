// @ts-nocheck
'use client';

// Los deportes que el onboarding ofrece al atleta — leídos del CATÁLOGO.
//
// Antes vivían en `lib/onboarding/sports-catalog.ts`, una lista de ocho entradas
// escritas a mano que no era el catálogo: ofrecía `hiking` (que no existe), trataba
// `ciclismo-indoor` como una modalidad de ciclismo cuando el catálogo lo sirve como
// DEPORTE, y usaba códigos en inglés de los que solo `running` coincidía con beta. El
// primer contacto del usuario con el producto le enseñaba un catálogo que no era el
// catálogo: elegía deportes que después no iba a encontrar. Esa lista ya no existe;
// esto es lo que la sustituye, y el guard `catalog:audit` impide que vuelva.
//
// Decisión: `handbook/decisions/2026-07-006-dato-real-en-cuanto-el-endpoint-existe.md`.
//
// ── MODALIDADES ────────────────────────────────────────────────────────────────
// El onboarding NO pide modalidades y nunca las pidió: el campo `modalities` de la
// lista vieja era código muerto (ninguna pantalla lo renderizaba). Por eso aquí no se
// consulta `GET /sports-catalog/disciplines`: pedir datos que nadie dibuja es una
// petición de red gratis en la pantalla más sensible del producto.
//
// Consecuencia directa: un deporte SIN modalidades es seleccionable como cualquier
// otro. Trailrunning y Piragüismo están hoy así en beta y aun así deben poder elegirse
// — el atleta declara qué practica, no con qué modalidad va a grabar una sesión. Es lo
// contrario de lo que hace el modal Nueva sesión, que sí los oculta, y con razón: allí
// la actividad se graba CONTRA una modalidad y sin ninguna el usuario se quedaría
// atrapado ante una lista vacía. Aquí no hay nada contra lo que quedarse atrapado.
//
// ── AUTENTICACIÓN ──────────────────────────────────────────────────────────────
// `GET /sports-catalog/sports` exige sesión (401 sin ella). El wizard corre siempre
// con sesión: `/onboarding/*` está declarada `requiresAuth: true` en `lib/routes/
// config.ts`, así que el middleware manda al login a quien no la tenga, y el propio
// wizard ya llama a `GET /onboarding/progress`, que en beta responde 401 exactamente
// igual. Si el catálogo diera 401, `apiClient` refresca con la cookie httpOnly y
// reintenta antes de que la pantalla vea un error.

import { type Sport, sportColor, useSportsQuery } from '@/shared/sports-catalog';
import { useMemo } from 'react';

/** Un deporte del catálogo tal como lo pinta el onboarding. */
export interface OnboardingSportOption {
  /** `code` del catálogo: lo que se persiste y lo que resuelve el pictograma. */
  code: string;
  /** Nombre servido por el catálogo en el locale activo. El FE no traduce deportes. */
  name: string;
  /**
   * `colorHex` del catálogo, o `NEUTRAL_SPORT_COLOR` si el deporte no tiene color.
   * Nunca el color de otro deporte.
   */
  color: string;
}

export interface OnboardingSportCatalog {
  /** Deportes ofrecibles, en el orden en que los sirve el catálogo. */
  options: ReadonlyArray<OnboardingSportOption>;
  /** `code` → nombre, para las pantallas que solo tienen códigos guardados. */
  optionByCode: ReadonlyMap<string, OnboardingSportOption>;
  /** El catálogo todavía no ha llegado: la pantalla dibuja su estado de carga. */
  isPending: boolean;
  /** El catálogo falló: la pantalla lo dice y ofrece reintentar. NO es una excepción. */
  isError: boolean;
  /** El catálogo llegó vacío (o sin deportes activos): también es un estado dibujado. */
  isEmpty: boolean;
  /** Reintento manual del catálogo, para el botón del estado de error. */
  retry: () => void;
}

function toOption(sport: Sport): OnboardingSportOption {
  return {
    code: sport.code,
    name: sport.name,
    color: sportColor(sport),
  };
}

/**
 * Deportes del catálogo, listos para pintar en el wizard.
 *
 * Filtra por `isActive`: un deporte dado de baja en el back-office deja de ofrecerse
 * en el acto. No inventa colores ni nombres — lo que el catálogo no sirve se queda sin
 * servir: `NEUTRAL_SPORT_COLOR` para el color, y el propio `code` como último recurso
 * para el nombre (lo resuelve cada pantalla con `?? code`).
 */
export function useOnboardingSportCatalog(): OnboardingSportCatalog {
  const query = useSportsQuery('selectable');

  const options = useMemo(
    () => (query.data ?? []).filter((sport) => sport.isActive).map(toOption),
    [query.data],
  );

  const optionByCode = useMemo(
    () => new Map(options.map((option) => [option.code, option])),
    [options],
  );

  return {
    options,
    optionByCode,
    isPending: query.isPending,
    isError: query.isError,
    isEmpty: !query.isPending && !query.isError && options.length === 0,
    retry: () => {
      void query.refetch();
    },
  };
}

/**
 * `code` → nombre del catálogo, para las pantallas que solo tienen códigos guardados
 * (nivel, objetivos, resumen del wizard coach) y no ofrecen una lista.
 *
 * Deliberadamente NO expone estado de carga: esas pantallas no eligen deportes, solo
 * rotulan los que el atleta ya eligió, así que un catálogo en vuelo o caído no las
 * bloquea — cada deporte se rotula con su `code` hasta que llegue su nombre.
 */
export function useOnboardingSportNames(): Readonly<Record<string, string>> {
  const { options } = useOnboardingSportCatalog();
  return useMemo(() => {
    const names: Record<string, string> = {};
    for (const option of options) names[option.code] = option.name;
    return names;
  }, [options]);
}
