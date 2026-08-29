'use client';

// my-team-container.tsx — wiring de planning/my-team (R015).
//
// Aquí vive todo lo que el view no puede tener: la query, las cuatro mutaciones, el
// estado de los modales y las rutas. El view sólo emite intenciones.
//
// La ruta del calendario se arma con el slug de la URL (`useParams`) y no con la
// temporada activa del store: estás mirando el equipo de ESTA temporada, así que el
// calendario al que se salta tiene que ser el de ESTA temporada, aunque el store
// apunte a otra.

import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { withSeasonSlug } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import type {
  InviteTeamMemberRequest,
  TeamAssistant,
  TeamPermission,
  TeamScope,
} from '../api/contracts/my-team.contract';
import {
  useInviteTeamMemberMutation,
  useMyTeamQuery,
  useRemoveTeamMemberMutation,
  useResendTeamInviteMutation,
  useTeamMemberActivityQueries,
  useUpdateTeamPermissionMutation,
} from '../api/queries';
import { InviteMemberModal } from './invite-member-modal';
import { MemberPermissionModal } from './member-permission-modal';
import { MyTeamView } from './my-team-view';
import { RemoveMemberModal } from './remove-member-modal';

export function MyTeamContainer() {
  const seasonSlug = useParams<{ seasonSlug?: string }>()?.seasonSlug ?? '';
  // El roster se pide POR TEMPORADA: lo que le toca a alguien depende de en cuál estás.
  const { data, isPending, isError, refetch } = useMyTeamQuery(seasonSlug);

  // Un instante por render que baja a todas las filas (ver roster-dates.ts).
  const now = useMemo(() => new Date(), []);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [permissionMemberId, setPermissionMemberId] = useState<string | null>(null);
  const [removeMemberId, setRemoveMemberId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  // Varios a la vez: comparar a dos atletas es justo para lo que se abre esto, y un
  // acordeón que cierra al abrir el siguiente obliga a ir y volver.
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());

  /**
   * EL REGISTRO SE PIDE AL DESPLEGAR, no al entrar. `Array.from` sobre el conjunto de
   * abiertos: con nadie desplegado la lista va vacía y no sale ni una petición, que es
   * exactamente lo que tiene que pasar en la carga de la pantalla.
   *
   * `useMemo` sobre `expandedIds` y no sobre el `Set` recién construido: el conjunto sólo
   * cambia de identidad cuando alguien abre o cierra, así que la lista de claves de query
   * es estable entre renders y no dispara refetch por un re-render cualquiera.
   */
  const expandedList = useMemo(() => Array.from(expandedIds), [expandedIds]);
  const activity = useTeamMemberActivityQueries(expandedList, seasonSlug);

  const invite = useInviteTeamMemberMutation();
  const resend = useResendTeamInviteMutation();
  const updatePermission = useUpdateTeamPermissionMutation();
  const removeMember = useRemoveTeamMemberMutation();

  const members = data?.members ?? [];
  const permissionMember =
    (members.find((m) => m.id === permissionMemberId && m.role === 'assistant_coach') as
      | TeamAssistant
      | undefined) ?? null;
  const removeTarget = members.find((m) => m.id === removeMemberId) ?? null;

  /**
   * Calendario de ESTA temporada.
   *
   * Llevaba `?athlete=<id>` para abrirlo centrado en la persona de la fila, pero el
   * calendario sólo lee `date`, `new`, `newSession` y `prefill`: el parámetro se
   * ignoraba y las cinco filas acababan en la misma pantalla mientras el botón daba
   * a entender otra cosa. Un enlace que promete un filtro que no existe es peor que
   * uno que sólo dice "aquí está el plan". Cuando el calendario sepa filtrar por
   * atleta se le vuelve a colgar el parámetro y esto empieza a cumplir lo que dice.
   */
  const calendarHref = seasonSlug
    ? withSeasonSlug(ROUTES.app.season.bySeason.programming(), seasonSlug)
    : ROUTES.app.season.programming();

  /**
   * A QUÉ se invita. Sale de la temporada que el servidor resolvió, no del formulario:
   * la temporada es la página en la que estás, no una pregunta más que hacerle al
   * entrenador. Sin temporada resuelta el ámbito es el equipo entero, que es lo único
   * cierto que se puede afirmar entonces.
   */
  const inviteScope: TeamScope = data?.season
    ? { kind: 'season', seasonId: data.season.id, seasonName: data.season.name }
    : { kind: 'team', seasonId: null, seasonName: null };

  function handleInviteSubmit(body: Omit<InviteTeamMemberRequest, 'scope'>) {
    invite.mutate({ ...body, scope: inviteScope }, { onSuccess: () => setInviteOpen(false) });
  }

  function handleToggleMember(memberId: string) {
    setExpandedIds((open) => {
      const next = new Set(open);
      if (!next.delete(memberId)) next.add(memberId);
      return next;
    });
  }

  /**
   * EL RESULTADO DEL REENVIO TIENE QUE LLEGAR A LA PANTALLA.
   *
   * Aqui solo se limpiaba el `pendingId` y `resend.isError` no se pasaba NUNCA a la
   * vista. Medido: si el reenvio falla, el boton gira, vuelve a su sitio y no pasa nada
   * mas — cero mensaje. Y si va bien, tampoco: lo unico que cambia es la fecha de
   * caducidad tras el `invalidate`, que hay que estar mirando para verla.
   *
   * Un boton que se comporta igual tanto si funciona como si no es peor que un boton
   * apagado: invita a pulsarlo otra vez.
   */
  const [reenvio, setReenvio] = useState<{
    memberId: string;
    estado: 'ok' | 'error';
  } | null>(null);

  function handleResend(memberId: string) {
    setPendingId(memberId);
    setReenvio(null);
    resend.mutate(memberId, {
      onSuccess: () => setReenvio({ memberId, estado: 'ok' }),
      onError: () => setReenvio({ memberId, estado: 'error' }),
      onSettled: () => setPendingId(null),
    });
  }

  function handlePermissionSubmit(memberId: string, permission: TeamPermission) {
    updatePermission.mutate(
      { memberId, permission },
      { onSuccess: () => setPermissionMemberId(null) },
    );
  }

  function handleRemoveConfirm(memberId: string) {
    removeMember.mutate(memberId, { onSuccess: () => setRemoveMemberId(null) });
  }

  return (
    <>
      <MyTeamView
        members={members}
        teamName={data?.teamName}
        season={data?.season ?? null}
        loading={isPending}
        error={isError}
        now={now}
        messagesHref={ROUTES.app.messages()}
        calendarHref={calendarHref}
        pendingId={pendingId}
        expandedIds={expandedIds}
        activityByMember={activity.byMember}
        onToggleMember={handleToggleMember}
        onRetryActivity={activity.retry}
        onRetry={() => refetch()}
        onInvite={() => setInviteOpen(true)}
        onResendInvite={handleResend}
        reenvio={reenvio}
        onOpenPermissions={setPermissionMemberId}
        onRemove={setRemoveMemberId}
      />

      <InviteMemberModal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        submitting={invite.isPending}
        submitError={invite.isError}
        onSubmit={handleInviteSubmit}
      />

      <MemberPermissionModal
        member={permissionMember}
        open={permissionMember !== null}
        onOpenChange={(open) => !open && setPermissionMemberId(null)}
        submitting={updatePermission.isPending}
        submitError={updatePermission.isError}
        onSubmit={handlePermissionSubmit}
      />

      <RemoveMemberModal
        member={removeTarget}
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveMemberId(null)}
        submitting={removeMember.isPending}
        submitError={removeMember.isError}
        onConfirm={handleRemoveConfirm}
      />
    </>
  );
}
