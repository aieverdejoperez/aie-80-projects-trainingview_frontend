// planning/sessions — TanStack Query hooks (sesiones de entrenamiento).
//
// Queries: listado + detalle. Mutaciones: alta (POST), guardado parcial (PATCH) y baja
// (DELETE). Envuelven las funciones tipadas del contrato sessions. El alta y el guardado
// invalidan el listado aquí (es cache, no side effect de pantalla); la navegación
// y el tracking siguen viviendo en el container vía onSuccess/onError.
//
// EL ÁMBITO SE INYECTA AQUÍ, NO EN CADA LLAMANTE. El sujeto de la URL
// (`lib/coaching/subject.ts`) se traduce a `scope` en las tres mutaciones. Es
// deliberado: si cada pantalla tuviera que acordarse de pasarlo, la primera que se
// olvidara editaría la sesión del GRUPO —a 24 personas— creyendo que tocaba la de uno.
// Quien necesite otro ámbito lo pasa explícito en el body y esa elección manda.

'use client';

import { useSubject } from '@/lib/coaching/use-subject';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type SessionScope, subjectToScope } from '../contracts/session-scope.contract';
import {
  type CreateSessionRequest,
  type ListSessionsParams,
  type ListSessionsResponse,
  type SessionWriteResult,
  type TrainingSession,
  type UpdateSessionRequest,
  createSession,
  deleteSessionInScope,
  getSession,
  listSessions,
  updateSessionInScope,
} from '../contracts/sessions.contract';

const SESSIONS_KEY = ['planning', 'sessions'] as const;
/**
 * El calendario lee los MISMOS datos por otro endpoint. Sin invalidarlo, crear una
 * sesión o sobrescribir la del grupo se veía en el listado y no en la rejilla, que es
 * donde el usuario está mirando.
 */
const CALENDAR_KEY = ['planning', 'calendar'] as const;
export const sessionsListKey = (params?: ListSessionsParams) =>
  [...SESSIONS_KEY, 'list', params ?? {}] as const;
export const sessionDetailKey = (id: string) => [...SESSIONS_KEY, 'detail', id] as const;

export interface UseSessionsQueryOptions {
  /** Desactiva la query mientras el filtro no esté resuelto (p. ej. slug→seasonId). */
  enabled?: boolean;
}

/**
 * Listado de sesiones DEL SUJETO que la URL indique (`lib/coaching/subject.ts`).
 *
 * Con `?athlete=` devuelve su calendario RESUELTO (personales + las de sus grupos −
 * sobrescritas − excluidas) y con `?group=` lo que ese grupo entrena. En los dos casos
 * cada fila es un `ResolvedSessionSummary`: lleva `scope`, `origin`, `overrideOf` y
 * `divergedFromGroup`, que es lo que la UI necesita para poder explicar de dónde sale
 * cada sesión y a quién le cambia la vida editarla.
 *
 * El sujeto se lee AQUÍ y no se exige a cada llamante porque es contexto de pantalla,
 * no un argumento de la consulta: vive en la URL, lo escribe el carril de roster y lo
 * leen todas las pantallas de temporada. Pedir que cada sitio lo pase a mano garantiza
 * que uno se olvide — y olvidarse no da un error, da la lista de sesiones del
 * entrenador presentada como si fuera la del atleta seleccionado.
 *
 * Quien necesite fijar el sujeto (un listado que no dependa de la URL) lo pasa en
 * `params.subject` y esa elección manda. Sin sujeto en la URL = `self` = exactamente
 * la misma petición y el mismo comportamiento de siempre.
 */
export function useSessionsQuery(
  params?: ListSessionsParams,
  options: UseSessionsQueryOptions = {},
) {
  const urlSubject = useSubject();
  // El sujeto entra en `params` y por tanto en la queryKey: sin él, cambiar de atleta
  // devolvería la caché del anterior sin una sola petición de red que lo delatara.
  const effectiveParams: ListSessionsParams = {
    ...params,
    subject: params?.subject ?? urlSubject,
  };

  return useQuery<ListSessionsResponse>({
    queryKey: sessionsListKey(effectiveParams),
    queryFn: () => listSessions(effectiveParams),
    staleTime: 30 * 1000,
    enabled: options.enabled ?? true,
  });
}

export function useSessionQuery(id: string) {
  return useQuery<TrainingSession>({
    queryKey: sessionDetailKey(id),
    queryFn: () => getSession(id),
    staleTime: 30 * 1000,
    enabled: Boolean(id),
  });
}

/** Invalida todo lo que muestra sesiones: listado, detalle y rejilla del calendario. */
function invalidateSessionViews(
  queryClient: ReturnType<typeof useQueryClient>,
  sessionId?: string,
): void {
  void queryClient.invalidateQueries({ queryKey: SESSIONS_KEY });
  void queryClient.invalidateQueries({ queryKey: CALENDAR_KEY });
  void queryClient.invalidateQueries({ queryKey: ['planning', 'programming'] });
  if (sessionId) {
    void queryClient.invalidateQueries({
      queryKey: ['session-detail', sessionId],
    });
  }
}

export interface UseCreateSessionMutationOptions {
  onSuccess?: (data: TrainingSession) => void;
  onError?: (error: unknown) => void;
}

/**
 * POST training-sessions → 201 con el recurso ENTERO. De aquí sale el id real con
 * el que se abre el editor: sin esta mutación el editor nunca tiene sesión.
 *
 * Con un GRUPO seleccionado la sesión nace de ÁMBITO GRUPO —prescrita a todos sus
 * miembros de una vez—, no como una sesión suelta del entrenador.
 */
export function useCreateSessionMutation(options: UseCreateSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  const scope = subjectToScope(useSubject());

  return useMutation<TrainingSession, unknown, CreateSessionRequest>({
    mutationFn: (body) => createSession({ ...body, scope: body.scope ?? scope ?? undefined }),
    onSuccess: (data) => {
      queryClient.setQueryData(sessionDetailKey(data.id), data);
      invalidateSessionViews(queryClient, data.id);
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}

export interface UseUpdateSessionMutationOptions {
  onSuccess?: (data: TrainingSession) => void;
  onError?: (error: unknown) => void;
  /**
   * La edición no tocó la sesión pedida: creó una SOBRESCRITURA personal (201) y `data`
   * es un recurso NUEVO con otro id. Quien navegue o guarde el id abierto tiene que
   * enterarse; quien sólo repinte, no.
   */
  onOverrideCreated?: (data: TrainingSession, originalId: string) => void;
}

/**
 * PATCH training-sessions/{id} → responde el recurso ENTERO, no un delta.
 *
 * Mirando a un ATLETA una sesión que viene del grupo, esto NO edita la del grupo: crea
 * la sobrescritura personal de ese atleta (el backend responde 201) y lo que llega en
 * `onSuccess` es la sesión nueva. Ver `session-scope.contract.ts`.
 */
export function useUpdateSessionMutation(options: UseUpdateSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  const scope = subjectToScope(useSubject());

  return useMutation<
    SessionWriteResult & { originalId: string },
    unknown,
    { id: string; body: UpdateSessionRequest }
  >({
    mutationFn: async ({ id, body }) => {
      const result = await updateSessionInScope(id, {
        ...body,
        scope: body.scope ?? scope ?? undefined,
      });
      return { ...result, originalId: id };
    },
    onSuccess: ({ outcome, session, originalId }) => {
      queryClient.setQueryData(sessionDetailKey(session.id), session);
      invalidateSessionViews(queryClient, session.id);
      // La original también cambia de aspecto para ese atleta: deja de verse.
      if (originalId !== session.id) invalidateSessionViews(queryClient, originalId);
      if (outcome === 'override-created') options.onOverrideCreated?.(session, originalId);
      options.onSuccess?.(session);
    },
    onError: options.onError,
  });
}

export interface UseDeleteSessionMutationOptions {
  onSuccess?: (id: string) => void;
  onError?: (error: unknown) => void;
  /**
   * No se borró nada: se registró que ESE atleta no hace esa sesión de grupo. La sesión
   * sigue viva para el resto, y la UI debería decirlo en vez de anunciar un borrado.
   */
  onExcluded?: (id: string, athleteId: string) => void;
}

/**
 * DELETE training-sessions/{id} → 204 si se borra de verdad, 201 con la EXCLUSIÓN si el
 * sujeto es un atleta y la sesión es del grupo.
 */
export function useDeleteSessionMutation(options: UseDeleteSessionMutationOptions = {}) {
  const queryClient = useQueryClient();
  const scope: SessionScope | null = subjectToScope(useSubject());

  return useMutation<
    Awaited<ReturnType<typeof deleteSessionInScope>>,
    unknown,
    string | { id: string; scope?: SessionScope | null }
  >({
    mutationFn: (input) => {
      const id = typeof input === 'string' ? input : input.id;
      const effective = typeof input === 'string' ? scope : (input.scope ?? scope);
      return deleteSessionInScope(id, effective);
    },
    onSuccess: (result, input) => {
      const id = typeof input === 'string' ? input : input.id;
      invalidateSessionViews(queryClient, id);
      if (result.outcome === 'excluded') {
        options.onExcluded?.(id, result.exception.athleteId);
      }
      options.onSuccess?.(id);
    },
    onError: options.onError,
  });
}
