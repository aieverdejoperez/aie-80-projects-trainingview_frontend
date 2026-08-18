'use client';
import { RELATIONSHIPS_DICTIONARIES } from '@/lib/i18n/dictionaries/relationships';
import { useDict } from '@/lib/i18n/provider';
import {
  AutoSkeleton,
  Button,
  Card,
  CardBody,
  Pill,
  TabBar,
  Text,
  tabPanelProps,
} from '@/shared/ui';
import type { UserRelation } from '../api/contracts/relationships.contract';
import type { RelationshipCandidate } from './relationship-candidates';
import {
  ACTIVE_RELATION_ACCESS_LABEL,
  canRespondToRelation,
  relationsForTab,
} from './relationships-model';
export type RelationshipTab = 'received' | 'sent' | 'active' | 'history';

type Props = {
  currentUserId: string;
  relations: UserRelation[];
  candidateUsers: RelationshipCandidate[];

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

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'No pudimos completar la operación. Intenta nuevamente.';
export function RelationshipsView({
  currentUserId,
  relations,
  candidateUsers,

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
  const t = useDict(RELATIONSHIPS_DICTIONARIES);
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
              {t.recipientLabel}
            </Text>
            <select
              aria-label={t.recipientLabel}
              value={recipientId}
              onChange={(e) => onRecipientChange(e.target.value)}
              className="h-10 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm"
            >
              <option value="">{t.selectUser}</option>
              {candidateUsers.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            eventId="relationships.request"
            onClick={onRequest}
            loading={requestPending}
            disabled={!recipientId.trim() || requestPending}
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
      {/* RECIBIDAS / ENVIADAS / ACTIVAS / HISTORIAL. Era un `<nav>` con cuatro `Button`
          sueltos y la activa distinguida sólo por `variant="secondary"` frente a `ghost`:
          un borde gris claro contra nada, sobre una pantalla que ya lleva un `Button`
          primario («Solicitar») y hasta tres botones por tarjeta debajo. Sin `role="tab"`
          ni `aria-selected`, y `<nav>` es peor que neutro aquí: promete NAVEGACIÓN —cuatro
          destinos— cuando las cuatro son la misma página filtrada, así que un lector de
          pantalla las listaba en el índice de secciones como si llevaran a otro sitio. */}
      <TabBar
        id="relationships"
        ariaLabel={t.relationshipsLabel}
        eventId="relationships.tab.select"
        value={tab}
        onChange={onTabChange}
        tabs={(Object.keys(labels) as RelationshipTab[]).map((item) => ({
          key: item,
          label: labels[item],
        }))}
      />
      <div {...tabPanelProps('relationships', tab)}>
        {loading ? (
          <AutoSkeleton variant="list" items={3} />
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
                          Usuario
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
                          ? `Solicitud de ${other}`
                          : r.status === 'active'
                            ? ACTIVE_RELATION_ACCESS_LABEL
                            : `Solicitud enviada a ${other}`}
                      </Text>
                      {received && (
                        <div className="flex gap-2">
                          <Button
                            eventId="relationships.accept"
                            size="sm"
                            onClick={() => onAccept(r.id)}
                            loading={transitionPending}
                            disabled={transitionPending}
                          >
                            Aceptar
                          </Button>
                          <Button
                            eventId="relationships.reject"
                            variant="danger"
                            size="sm"
                            onClick={() => onReject(r.id)}
                            loading={transitionPending}
                            disabled={transitionPending}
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
      </div>
    </main>
  );
}
