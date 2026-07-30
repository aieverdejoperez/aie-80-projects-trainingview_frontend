'use client';
import { Button, Card, CardBody, Pill, Text } from '@/shared/ui';
import type { UserRelation } from '../api/contracts/relationships.contract';
import {
  ACTIVE_RELATION_ACCESS_LABEL,
  canRespondToRelation,
  relationsForTab,
} from './relationships-model';
export type RelationshipTab = 'received' | 'sent' | 'active' | 'history';
type UserOption = { id: string; name: string };
type Props = {
  currentUserId: string;
  relations: UserRelation[];
  users: UserOption[];
  tab: RelationshipTab;
  onTabChange: (tab: RelationshipTab) => void;
  recipientId: string;
  onRecipientChange: (id: string) => void;
  onRequest: () => void;
  requestPending: boolean;
  requestSuccess: boolean;
  requestError: unknown;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  transitionPending: boolean;
  transitionError: unknown;
  loading: boolean;
  error: unknown;
};
const labels: Record<RelationshipTab, string> = {
  received: 'Recibidas',
  sent: 'Enviadas',
  active: 'Activas',
  history: 'Historial',
};
const names: Record<string, string> = {
  '00000000-0000-4000-8000-000000000001': 'Ramón',
  '00000000-0000-4000-8000-000000000002': 'Núria Camps',
  '00000000-0000-4000-8000-000000000003': 'Santiago Ríos',
  '00000000-0000-4000-8000-000000000004': 'Mara Duarte',
};
const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'No pudimos completar la operación. Intenta nuevamente.';
export function RelationshipsView({
  currentUserId,
  relations,
  users,
  tab,
  onTabChange,
  recipientId,
  onRecipientChange,
  onRequest,
  requestPending,
  requestSuccess,
  requestError,
  onAccept,
  onReject,
  transitionPending,
  transitionError,
  loading,
  error,
}: Props) {
  const visible = relationsForTab(relations, currentUserId, tab);
  return (
    <main className="flex flex-col gap-6" data-page-id="PAGE-R021-Relationships">
      <header>
        <Text as="h1" family="display" size="3xl" weight="semibold" tone="strong">
          Relaciones entre usuarios
        </Text>
        <Text as="p" size="sm" tone="muted">
          Solicita una relación y responde las solicitudes recibidas.
        </Text>
      </header>
      <Card>
        <CardBody className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-60 flex-1 flex-col gap-1">
            <Text as="span" size="xs" weight="semibold" tone="muted">
              Solicitar relación con
            </Text>
            <select
              aria-label="Usuario destinatario"
              value={recipientId}
              onChange={(e) => onRecipientChange(e.target.value)}
              className="h-10 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <Button
            eventId="relationships.request"
            onClick={onRequest}
            loading={requestPending}
            disabled={!users.length}
          >
            Solicitar
          </Button>
        </CardBody>
      </Card>
      {requestSuccess && (
        <Text as="p" size="sm" tone="primary">
          Solicitud enviada. La otra persona debe responderla.
        </Text>
      )}
      {requestError != null && (
        <Text as="p" size="sm" tone="danger" role="alert">
          {errorMessage(requestError)}
        </Text>
      )}
      {transitionError != null && (
        <Text as="p" size="sm" tone="danger" role="alert">
          {errorMessage(transitionError)}
        </Text>
      )}
      <nav aria-label="Relaciones" className="flex flex-wrap gap-2">
        {(Object.keys(labels) as RelationshipTab[]).map((item) => (
          <Button
            key={item}
            eventId="relationships.tab.select"
            eventProps={{ tab: item }}
            variant={tab === item ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onTabChange(item)}
          >
            {labels[item]}
          </Button>
        ))}
      </nav>
      {loading ? (
        <Text as="p" size="sm" tone="muted">
          Cargando relaciones…
        </Text>
      ) : error ? (
        <Text as="p" size="sm" tone="danger" role="alert">
          {errorMessage(error)}
        </Text>
      ) : !visible.length ? (
        <Text as="p" size="sm" tone="muted">
          No hay relaciones en este estado.
        </Text>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((r) => {
            const other =
              r.requesterUserId === currentUserId ? r.recipientUserId : r.requesterUserId;
            const received = canRespondToRelation(r, currentUserId);
            return (
              <li key={r.id}>
                <Card>
                  <CardBody className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <Text as="h2" size="sm" weight="semibold" tone="strong">
                        {names[other] ?? 'Usuario'}
                      </Text>
                      <Pill
                        tone={
                          r.status === 'active'
                            ? 'success'
                            : r.status === 'rejected'
                              ? 'neutral'
                              : 'primary'
                        }
                        variant="outline"
                      >
                        {r.status === 'active'
                          ? 'Activa'
                          : r.status === 'rejected'
                            ? 'Rechazada'
                            : received
                              ? 'Recibida'
                              : 'Enviada'}
                      </Pill>
                    </div>
                    <Text as="p" size="xs" tone="muted">
                      {received
                        ? `Solicitud de ${names[other] ?? 'usuario'}`
                        : r.status === 'active'
                          ? ACTIVE_RELATION_ACCESS_LABEL
                          : `Solicitud enviada a ${names[other] ?? 'usuario'}`}
                    </Text>
                    {received && (
                      <div className="flex gap-2">
                        <Button
                          eventId="relationships.accept"
                          size="sm"
                          onClick={() => onAccept(r.id)}
                          loading={transitionPending}
                        >
                          Aceptar
                        </Button>
                        <Button
                          eventId="relationships.reject"
                          variant="danger"
                          size="sm"
                          onClick={() => onReject(r.id)}
                          loading={transitionPending}
                        >
                          Rechazar
                        </Button>
                      </div>
                    )}
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
