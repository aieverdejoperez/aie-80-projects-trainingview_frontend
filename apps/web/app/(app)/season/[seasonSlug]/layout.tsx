'use client';

// Layout del segmento [seasonSlug] — guard client de la TEMPORADA activa.
// Resuelve el slug (SOLO por sufijo de id; el nombre puede estar stale):
//   · id desconocido/ambiguo → redirect a la misma sub-ruta de la temporada activa.
//   · id válido pero no activo → setActiveSeason(id) (cambio real de temporada).
//   · slug no canónico (solo-sufijo o stale tras rename) → router.replace a la
//     forma canónica actual, preservando locale y sub-ruta.
// Client a propósito: la temporada activa vive en el store (localStorage) y la
// lista la sirve el backend (season-store, F2).

import { RosterRailContainer } from '@/components/roster/roster-rail-container';
import { useAuthMeQuery } from '@/features/auth/api/queries';
import {
  buildSeasonSlug,
  extractSlugHash,
  replaceSeasonSlugInUrl,
  resolveSeasonIdFromSlug,
  useCheckSeasonSuffixQuery,
  useRequestSeasonAccessMutation,
  useSeasonStore,
  useSeasonsHydrated,
  useSubjectActiveSeason,
  useSubjectSeasons,
} from '@/features/planning/seasons';
import { CoachOwnSeasonEmptyState } from '@/features/planning/seasons/components/coach-own-season-empty-state';
import { SeasonEmptyState } from '@/features/planning/seasons/components/season-empty-state';
import { useSubject } from '@/lib/coaching/use-subject';
import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { Button, Icon } from '@/shared/ui';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

/**
 * Pantallas de este segmento que NO leen `?athlete=` y por tanto no deben enseñar el
 * carril de atletas. Se compara por el ÚLTIMO segmento de la ruta y no con un builder de
 * `ROUTES` porque aquí hace falta el sufijo, no la URL entera —el slug de la temporada va
 * en medio— y el guard B9 persigue las rutas literales con barra inicial, no los sufijos.
 *
 * La lista se vacía sola: en cuanto una de estas pantallas aprenda a filtrar por sujeto,
 * se borra su línea de aquí y el carril vuelve.
 */
const RAIL_BLIND_SCREENS = ['my-coaches', 'my-team'] as const;

export default function SeasonSlugLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ seasonSlug: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useLocalizedRouter();
  const { data: authUser } = useAuthMeQuery();
  const userId = authUser?.id ?? null;
  const subject = useSubject();
  const activeSeason = useSubjectActiveSeason(subject, userId);
  const available = useSubjectSeasons(subject, userId);
  const hydrated = useSeasonsHydrated(userId);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);
  const legacyDetailId = searchParams.get('id');
  const search = searchParams.toString();

  // Último replace emitido por este layout. Backstop duro: aunque la lógica de
  // arriba fallara, nunca se navega dos veces al MISMO destino → sin bucle.
  const lastReplaceRef = useRef<string | null>(null);

  // Sin ninguna temporada no hay destino al que canonicalizar: se muestra el
  // estado vacío. Es el caso de primer uso (cuenta recién creada).
  const hasNoSeasons = hydrated && available.length === 0;

  useEffect(() => {
    const slug = params.seasonSlug;
    if (!slug || !pathname) return;

    const replaceTo = (targetSlug: string) => {
      // Regla dura: NUNCA redirigir a un slug que no resuelve (era el origen del
      // bucle infinito: con la lista vacía el destino era el slug vacío, que
      // tampoco resolvía, y el efecto reintentaba en cada render).
      if (!targetSlug || targetSlug === slug) return;
      if (!resolveSeasonIdFromSlug(targetSlug, available)) return;
      const href = replaceSeasonSlugInUrl(pathname, targetSlug, search);
      if (lastReplaceRef.current === href) return;
      lastReplaceRef.current = href;
      router.replace(href);
    };

    const resolvedId = resolveSeasonIdFromSlug(slug, available);
    if (!resolvedId) {
      // La lista es caché hasta que responde el servidor: un slug que aún no
      // resuelve puede ser de una temporada que está por llegar. Se espera a
      // `hydrated` antes de dar el slug por inválido.
      if (!hydrated) return;
      // Sin temporadas no se navega: lo resuelve el estado vacío del render.
      if (available.length === 0) return;
      // Si llegamos aquí, el slug no pertenece a ninguna temporada visible
      // para el usuario. No redirigimos en silencio a la activa para evitar
      // confusión; se renderizará un error en la UI.
      return;
    }

    if (resolvedId !== activeSeason.id) {
      // El cambio re-dispara este efecto con la nueva activa; la
      // canonicalización (si toca) ocurre en esa pasada.
      setActiveSeason(resolvedId);
      return;
    }

    const entry = available.find((p) => p.id === resolvedId);
    if (entry) replaceTo(buildSeasonSlug(entry));
  }, [
    params.seasonSlug,
    pathname,
    router,
    search,
    activeSeason,
    available,
    hydrated,
    setActiveSeason,
  ]);

  // ─────────────────────────────────────────────────────────────────────────
  // TODOS los hooks van AQUÍ, antes de cualquier `return`.
  //
  // Esto reventaba la app entera bajo `/season/*` —plan, programación, calendario,
  // sesiones, performance, privacidad: veinte pantallas— con «Rendered fewer hooks than
  // expected». La causa: `if (hasNoSeasons) return <SeasonEmptyState />` estaba ENCIMA de
  // estos dos hooks. `hasNoSeasons` depende de `hydrated`, que pasa de false a true en
  // cuanto llega la lista de temporadas, así que el segundo render ejecutaba dos hooks
  // menos que el primero y React abortaba el árbol.
  //
  // Llamar siempre a los dos no cuesta nada: `useCheckSeasonSuffixQuery(null)` no
  // consulta, y la mutación solo se dispara si alguien pulsa el botón.
  const isSeasonNotFound =
    hydrated && available.length > 0 && !resolveSeasonIdFromSlug(params.seasonSlug, available);

  const slugSuffix = params.seasonSlug ? extractSlugHash(params.seasonSlug) : null;
  const { data: checkData, isLoading: checkLoading } = useCheckSeasonSuffixQuery(
    isSeasonNotFound ? slugSuffix : null,
  );
  const requestAccess = useRequestSeasonAccessMutation();
  const viewerRole = useViewerRole();

  // A partir de aquí ya no queda ningún hook: se puede volver cuando haga falta.

  // El carril se monta AQUÍ y no en cada pantalla: plan, calendario y sesión cuelgan
  // las tres de este segmento, así que hay un único punto de montaje y ninguna de las
  // tres vistas se entera de que existe.
  const showRosterRail = !RAIL_BLIND_SCREENS.some((screen) => pathname.endsWith(screen));

  if (viewerRole.isCoach && subject.kind === 'self') {
    return (
      <div className="flex items-start gap-3">
        {showRosterRail && <RosterRailContainer />}
        <div className="min-w-0 flex-1">
          <CoachOwnSeasonEmptyState />
        </div>
      </div>
    );
  }

  if (hasNoSeasons) return <SeasonEmptyState />;

  if (isSeasonNotFound) {
    if (checkLoading) {
      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center p-6">
          <Icon
            name="spinner"
            className="animate-spin text-[color:var(--color-text-muted)]"
            size={32}
          />
        </div>
      );
    }

    if (checkData?.exists) {
      return (
        <div
          className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-center p-6"
          role="alert"
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
            <Icon name="lock" size={32} />
          </span>
          <h1 className="text-xl font-bold text-[color:var(--color-text-strong)]">
            Esta temporada es de otro usuario
          </h1>
          <p className="text-sm text-[color:var(--color-text-muted)] max-w-md">
            No tienes acceso a esta temporada. Pulsa el botón invitar para solicitar acceso a ella.
          </p>
          <div className="flex flex-col gap-2 mt-4">
            <Button
              variant="primary"
              eventId="planning.season.create"
              disabled={requestAccess.isPending}
              onClick={() => {
                requestAccess.mutate(checkData.seasonId!, {
                  // Sin trabajo al acertar: el propio `isPending` del botón ya cuenta lo que
                  // pasa, y el fallo sí se trata en `onError`.
                  onSuccess: () => {
                    /* nada que hacer */
                  },
                  onError: (err) => console.error('Error al enviar la invitación.', err),
                });
              }}
            >
              {requestAccess.isPending ? 'Enviando...' : 'Invitar'}
            </Button>
            <Button
              variant="secondary"
              eventId="planning.season.not_found_fallback"
              onClick={() => {
                const fallback = available.find((p) => p.id === activeSeason.id) ?? available[0];
                if (fallback && pathname) {
                  const href = replaceSeasonSlugInUrl(pathname, buildSeasonSlug(fallback), search);
                  router.replace(href);
                }
              }}
            >
              Ir a mi temporada activa
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div
        className="flex min-h-[400px] flex-col items-center justify-center gap-4 text-center p-6"
        role="alert"
      >
        <h1 className="text-xl font-bold text-[color:var(--color-text-strong)]">
          Temporada no encontrada
        </h1>
        <p className="text-sm text-[color:var(--color-text-muted)] max-w-md">
          Esta temporada no existe o no tienes permisos para verla. Comprueba que el enlace es
          correcto.
        </p>
        <Button
          variant="secondary"
          className="mt-4"
          eventId="planning.season.not_found_fallback"
          onClick={() => {
            const fallback = available.find((p) => p.id === activeSeason.id) ?? available[0];
            if (fallback && pathname) {
              const href = replaceSeasonSlugInUrl(pathname, buildSeasonSlug(fallback), search);
              router.replace(href);
            }
          }}
        >
          Ir a mi temporada activa
        </Button>
      </div>
    );
  }

  // El carril se monta AQUÍ y no en cada pantalla: plan, calendario y sesión cuelgan
  // las tres de este segmento, así que hay un único punto de montaje y ninguna de las
  // tres vistas se entera de que existe. `items-start` para que el carril no estire
  // su alto al del calendario, que puede ser larguísimo.
  //
  // PERO no en TODAS las pantallas del segmento. El carril sirve para mirar el plan DE
  // OTRA PERSONA (`?athlete=<id>`), y hay dos que cuelgan de aquí y no leen ese
  // parámetro: Personal y Teams. Comprobado en el navegador: con y sin `?athlete=`, el
  // contenido de las dos es IDÉNTICO y la única petición sigue siendo la misma sin
  // parámetro. Es decir, ocho caras clicables prometiendo cambiar de persona sobre una
  // lista que nunca cambia.
  //
  // Se retira de esas dos hasta que sepan leer el sujeto. Un carril que no hace nada no
  // es neutral: enseña una promesa que la pantalla no cumple, y quien la prueba una vez
  // deja de fiarse del carril en las pantallas donde SÍ funciona.

  return (
    <div className="flex items-start gap-3">
      {showRosterRail && <RosterRailContainer />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
