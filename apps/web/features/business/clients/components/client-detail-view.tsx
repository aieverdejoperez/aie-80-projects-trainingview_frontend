'use client';

// figma-frame: /business/clients/[clientId]
//
// client-detail-view.tsx — la FICHA de un cliente. Visual PURO: recibe
// ClientDetailViewProps y no importa runtime de api/ (B8, sólo type-only del contrato).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PANTALLA
// ─────────────────────────────────────────────────────────────────────────────
//
// El botón «Abrir» de cada fila de la cartera no llevaba a ninguna parte: emitía su
// analítica y se quedaba ahí. Y detrás de ese botón faltaba algo más gordo que una
// pantalla: el modelo de SUSCRIPCIONES —contrato, mock y test hechos y probados— no lo
// usaba ni una sola interfaz. Se podía pausar, reanudar, cancelar y cambiar el método de
// cobro por API, y no había un solo sitio desde el que hacerlo.
//
// La ficha del cliente es el sitio natural, porque una suscripción no es un objeto suelto:
// es lo que ata a ESTA persona con lo que ha contratado. Por eso la pantalla se ordena
// alrededor de una sola pregunta —«¿qué tengo con esta persona y qué puedo hacer?»— en tres
// bloques:
//
//   1. QUIÉN ES y en qué paso del embudo está, con los pasos como botones: mover a alguien
//      de `lead` a `prueba` es el trabajo, no una consulta.
//   2. CUÁNTO VALE — lo que ha dejado (LTV), lo que aporta al mes (su MRR) y las señales de
//      si se va a quedar (sesiones, antigüedad, renovación).
//   3. QUÉ TIENE CONTRATADO — la lista de suscripciones con sus acciones. Es el bloque
//      grande porque es el único desde el que se toca dinero.
//
// COLOR: la doctrina del módulo. Una sola tinta de dato (`--color-olive`) para lo que es
// importe; el rojo SÓLO para lo que está mal (impagado, baja, riesgo alto) y siempre con
// palabra al lado; el lima únicamente en la acción y en el paso seleccionado del embudo.
// Nada identifica una serie por su color.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, KpiStrip, Text } from '@/shared/ui';
import { AlertTriangle, ArrowLeft, Ban, Pause, Play, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import type {
  Subscription,
  SubscriptionStatus,
} from '../../subscriptions/api/contracts/business-subscriptions.contract';
import { monthlyValueCents } from '../../subscriptions/lib/subscription-billing';
import type {
  BillingCycle,
  BusinessClient,
  ClientStatus,
} from '../api/contracts/business-clients.contract';
import { LIFECYCLE_ORDER, RISK_COLOR, STATUS_DOT, seniorityMonths } from '../lib/client-lifecycle';
import type { ClientDetailViewProps, SubscriptionAction } from './client-detail-view-props';

type ClientsDict = BusinessDict['clients'];

/** La única tinta de DATO de la pantalla. Igual que en el Resumen: las dos hablan igual. */
const INK = 'var(--color-olive)';

const EMPTY_CELL = '—';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function statusLabel(status: ClientStatus, t: ClientsDict): string {
  if (status === 'lead') return t.status_lead;
  if (status === 'trial') return t.status_trial;
  if (status === 'active') return t.status_active;
  if (status === 'paused') return t.status_paused;
  return t.status_churned;
}

function stageLabel(status: ClientStatus, t: ClientsDict): string {
  if (status === 'lead') return t.stage_lead;
  if (status === 'trial') return t.stage_trial;
  if (status === 'active') return t.stage_active;
  if (status === 'paused') return t.stage_paused;
  return t.stage_churned;
}

function cycleLabel(cycle: BillingCycle, t: ClientsDict): string {
  if (cycle === 'monthly') return t.cycle_monthly;
  if (cycle === 'quarterly') return t.cycle_quarterly;
  if (cycle === 'yearly') return t.cycle_yearly;
  return t.cycle_one_off;
}

function periodLabel(period: Subscription['billingPeriod'], t: ClientsDict): string {
  if (period === 'monthly') return t.cycle_monthly;
  if (period === 'quarterly') return t.cycle_quarterly;
  if (period === 'yearly') return t.cycle_yearly;
  return t.cycle_one_off;
}

function subStatusLabel(status: SubscriptionStatus, t: ClientsDict): string {
  if (status === 'active') return t.sub_status_active;
  if (status === 'past_due') return t.sub_status_past_due;
  if (status === 'paused') return t.sub_status_paused;
  return t.sub_status_canceled;
}

/**
 * Tono del estado de una suscripción. Sólo se tiñe lo que ES un problema: impagada (rojo)
 * y de baja (gris apagado, que no es un problema sino un final). Activa no necesita gritar.
 */
function subStatusTone(status: SubscriptionStatus): string | undefined {
  if (status === 'past_due') return 'var(--color-danger)';
  if (status === 'paused') return 'var(--color-warn)';
  if (status === 'canceled') return 'var(--color-label)';
  return undefined;
}

function methodLabel(method: Subscription['payment']['method'], t: ClientsDict): string {
  if (method === 'direct_debit') return t.method_direct_debit;
  if (method === 'card') return t.method_card;
  if (method === 'transfer') return t.method_transfer;
  return t.method_cash;
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ClientDetailView({
  client,
  subscriptions,
  currency,
  loading,
  error,
  notFound,
  pendingSubscriptionId,
  savingStatus,
  actionError,
  onChangeStatus,
  onSubscriptionAction,
  onSubscribe,
}: ClientDetailViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).clients;
  // Reloj congelado al montar: la antigüedad se mide con una sola vara en toda la ficha.
  const [now] = useState(() => new Date());

  return (
    <div
      data-page-id="PAGE-R030D-business-client-detail"
      data-figma-frame="R030D"
      className="mx-auto flex w-full max-w-[1180px] flex-col gap-3"
    >
      <Link
        href={ROUTES.app.business.clients()}
        data-event-id="business.clients.back"
        className="inline-flex w-fit items-center gap-1.5 text-2xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
      >
        <ArrowLeft size={13} aria-hidden />
        {t.back_to_clients}
      </Link>

      {loading ? (
        <DetailSkeleton />
      ) : notFound ? (
        <Notice>{t.detail_not_found}</Notice>
      ) : error || client === null ? (
        <Notice>{t.error}</Notice>
      ) : (
        <>
          <IdentityCard
            client={client}
            currency={currency}
            now={now}
            savingStatus={savingStatus}
            t={t}
            onChangeStatus={onChangeStatus}
          />
          <SubscriptionsCard
            subscriptions={subscriptions}
            currency={currency}
            pendingSubscriptionId={pendingSubscriptionId}
            actionError={actionError}
            t={t}
            onSubscriptionAction={onSubscriptionAction}
            onSubscribe={onSubscribe}
          />
        </>
      )}
    </div>
  );
}

// ─── Piezas compartidas ────────────────────────────────────────────────────

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'flex flex-col gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4',
        className,
      )}
    >
      {children}
    </section>
  );
}

function DataLabel({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
      {children}
    </span>
  );
}

// ─── 1 + 2. Quién es y cuánto vale ─────────────────────────────────────────

function IdentityCard({
  client,
  currency,
  now,
  savingStatus,
  t,
  onChangeStatus,
}: {
  client: BusinessClient;
  currency: string;
  now: Date;
  savingStatus: boolean;
  t: ClientsDict;
  onChangeStatus: (status: ClientStatus) => void;
}) {
  const months = seniorityMonths(client.joinedAtUtc, now);
  const seniority =
    months < 12
      ? `${months}${t.months_abbr}`
      : `${Math.floor(months / 12)}${t.years_abbr} ${months % 12}${t.months_abbr}`;

  return (
    <Card className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-sm font-bold text-[color:var(--color-text-strong)]"
          >
            {initials(client.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="truncate font-[family-name:var(--font-display)] text-2xl font-extrabold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
              {client.name}
            </h2>
            <Text size="sm" tone="muted">
              {client.email}
            </Text>
          </div>
        </div>

        {/* El riesgo va arriba y con palabra: es lo que decide si esta ficha se abre por
            curiosidad o porque hay que llamar hoy. */}
        {client.churnRisk === 'high' && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-2xs font-bold"
            style={{
              background: 'var(--color-danger-soft)',
              color: RISK_COLOR.high,
            }}
          >
            <AlertTriangle size={13} aria-hidden />
            {t.risk_high_notice}
          </span>
        )}
      </div>

      {/* EL EMBUDO COMO ACCIÓN. En la lista los pasos filtran; aquí MUEVEN. Es la misma
          hilera y por eso se reconoce, pero aquí cada paso es una decisión comercial.
          Y POR ESO ESTO NO ES UNA BARRA DE PESTAÑAS, aunque se le parezca: en la cartera
          pulsar un paso recorta una tabla, aquí lanza un PATCH (`updateClient.mutate`) que
          cambia el estado del cliente en el servidor. Una `TabBar` navega con las flechas del
          teclado y cambia de pestaña al llegar a ella: aquí eso sería dar de baja a un
          cliente por pasar el foco. Se queda como botones, que es lo que son. */}
      <div className="flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
        <DataLabel>{t.detail_lifecycle}</DataLabel>
        <div className="flex flex-wrap items-center gap-1.5">
          {LIFECYCLE_ORDER.map((status) => {
            const selected = client.status === status;
            return (
              <button
                key={status}
                type="button"
                data-event-id="business.clients.status.change"
                aria-pressed={selected}
                disabled={savingStatus || selected}
                onClick={() => onChangeStatus(status)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-default',
                  selected
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-inset)] hover:text-[color:var(--color-text-strong)]',
                )}
              >
                <span
                  aria-hidden
                  className="size-1.5 rounded-full"
                  style={{ background: STATUS_DOT[status] }}
                />
                {stageLabel(status, t)}
              </button>
            );
          })}
          <span className="ml-1 text-2xs text-[color:var(--color-label)]">
            {`${t.detail_current_stage} ${statusLabel(client.status, t)}`}
          </span>
        </div>
      </div>

      {/* CUÁNTO VALE. ERA una rejilla `md:grid-cols-5` de `gap-px` sobre fondo de borde. Cinco
          es primo: ningún número de columnas entre 1 y 5 lo reparte, así que por debajo de
          `md` («grid-cols-2») la quinta celda —las sesiones, que es la señal de fuga— se
          quedaba sola estirada a media pantalla. La banda compartida reparte cuando caben las
          cinco y desliza cuando no, sin fila huérfana.
          Se cae el oliva del LTV: era la tinta de dato de este módulo y aquí sólo decoraba una
          cifra que ya destaca por tamaño. Se queda el rojo de las cero sesiones, que es lo
          único de la fila sobre lo que hay que hacer algo hoy. */}
      <KpiStrip
        ariaLabel={t.detail_lifecycle}
        items={[
          {
            key: 'ltv',
            label: t.detail_ltv,
            value: formatMoney(client.lifetimeValueCents, currency),
          },
          {
            key: 'plan',
            label: t.detail_plan,
            value: client.plan ?? EMPTY_CELL,
            hint:
              client.planPriceCents !== null && client.billingCycle !== null
                ? `${formatMoney(client.planPriceCents, currency)} ${cycleLabel(client.billingCycle, t)}`
                : undefined,
          },
          {
            key: 'seniority',
            label: t.detail_seniority,
            value: seniority,
            hint: shortDate(client.joinedAtUtc),
          },
          {
            key: 'renews',
            label: t.detail_renews,
            value: client.renewsOnUtc === null ? EMPTY_CELL : shortDate(client.renewsOnUtc),
          },
          {
            key: 'sessions',
            label: t.detail_sessions,
            // Cero sesiones en un mes en un cliente vivo es la señal de fuga más barata que hay.
            value:
              client.sessionsLast30 === 0 &&
              (client.status === 'active' || client.status === 'paused') ? (
                <span style={{ color: 'var(--color-danger)' }}>{client.sessionsLast30}</span>
              ) : (
                String(client.sessionsLast30)
              ),
            hint: t.detail_sessions_hint,
          },
        ]}
      />
    </Card>
  );
}

// ─── 3. Qué tiene contratado ───────────────────────────────────────────────

function SubscriptionsCard({
  subscriptions,
  currency,
  pendingSubscriptionId,
  actionError,
  t,
  onSubscriptionAction,
  onSubscribe,
}: {
  subscriptions: Subscription[];
  currency: string;
  pendingSubscriptionId: string | null;
  actionError: boolean;
  t: ClientsDict;
  onSubscriptionAction: (subscription: Subscription, action: SubscriptionAction) => void;
  onSubscribe: () => void;
}) {
  const live = subscriptions.filter((sub) => sub.status === 'active' || sub.status === 'past_due');
  // El MRR de ESTE cliente, con la misma normalización a mes que el Resumen: un trimestral
  // de 240 € aporta 80 €/mes, no 240 €. Si se sumara el importe bruto, la ficha diría un
  // número que no cuadra con ninguna otra pantalla.
  const clientMrrCents = live.reduce((acc, sub) => acc + monthlyValueCents(sub), 0);

  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h3 className="text-[13px] font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.detail_subscriptions}
          </h3>
          {live.length > 0 && (
            <span className="text-2xs text-[color:var(--color-label)]">
              <strong className="font-bold tabular-nums" style={{ color: INK }}>
                {formatMoney(clientMrrCents, currency)}
              </strong>{' '}
              {t.detail_mrr_hint}
            </span>
          )}
        </div>
        <Button
          eventId="business.subscriptions.new"
          variant="primary"
          size="sm"
          onClick={onSubscribe}
        >
          <Plus size={14} aria-hidden />
          {t.detail_subscribe}
        </Button>
      </div>

      {actionError && (
        <p
          role="alert"
          className="rounded-[8px] px-3 py-2 text-xs"
          style={{
            background: 'var(--color-danger-soft)',
            color: 'var(--color-danger)',
          }}
        >
          {t.detail_action_error}
        </p>
      )}

      {subscriptions.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-[color:var(--color-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
          {t.detail_no_subscriptions}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {subscriptions.map((sub) => (
            <SubscriptionRow
              key={sub.id}
              subscription={sub}
              currency={currency}
              busy={pendingSubscriptionId === sub.id}
              t={t}
              onAction={onSubscriptionAction}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}

function SubscriptionRow({
  subscription,
  currency,
  busy,
  t,
  onAction,
}: {
  subscription: Subscription;
  currency: string;
  busy: boolean;
  t: ClientsDict;
  onAction: (subscription: Subscription, action: SubscriptionAction) => void;
}) {
  const tone = subStatusTone(subscription.status);
  const live = subscription.status === 'active' || subscription.status === 'past_due';
  const canceled = subscription.status === 'canceled';

  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0',
        // Una baja es historial: se atenúa para que no compita con lo que sigue vivo.
        canceled && 'opacity-60',
        busy && 'pointer-events-none opacity-50',
      )}
    >
      <div className="flex min-w-[180px] flex-1 flex-col gap-0.5">
        <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
          {subscription.serviceName}
        </span>
        <span className="flex flex-wrap items-center gap-1.5 text-2xs leading-tight text-[color:var(--color-text-muted)]">
          <span>{methodLabel(subscription.payment.method, t)}</span>
          <span>·</span>
          <span>{subscription.payment.automatic ? t.sub_automatic : t.sub_manual}</span>
          {/* Un medio de pago roto es lo único de la fila que se pinta en rojo: es lo que va
              a hacer fallar el cobro. */}
          {subscription.payment.health !== 'ok' && live && (
            <span
              className="inline-flex items-center gap-1 font-bold"
              style={{ color: 'var(--color-danger)' }}
            >
              <AlertTriangle size={10} aria-hidden />
              {t.sub_payment_broken}
            </span>
          )}
        </span>
      </div>

      <div className="flex w-[110px] shrink-0 flex-col gap-0.5">
        <span className="text-[13px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
          {formatMoney(subscription.agreedPriceCents, currency)}
        </span>
        <span className="text-2xs leading-tight text-[color:var(--color-label)]">
          {periodLabel(subscription.billingPeriod, t)}
        </span>
      </div>

      <div className="flex w-[104px] shrink-0 flex-col gap-0.5">
        <span className="text-2xs font-semibold leading-tight" style={{ color: tone }}>
          {subStatusLabel(subscription.status, t)}
        </span>
        <span className="text-2xs leading-tight text-[color:var(--color-label)]">
          {subscription.nextChargeAtUtc === null
            ? EMPTY_CELL
            : `${t.sub_next} ${shortDate(subscription.nextChargeAtUtc)}`}
        </span>
      </div>

      {/* ACCIONES. Una suscripción cancelada no ofrece ninguna: un contrato terminado no se
          edita, se contrata otro. Lo dice el contrato y aquí se respeta en vez de enseñar
          botones que el servidor va a rechazar con un 409. */}
      <div className="flex shrink-0 items-center gap-1.5">
        {live && (
          <Button
            eventId="business.subscriptions.pause"
            eventProps={{ subscriptionId: subscription.id }}
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => onAction(subscription, 'pause')}
          >
            <Pause size={13} aria-hidden />
            {t.sub_pause}
          </Button>
        )}
        {subscription.status === 'paused' && (
          <Button
            eventId="business.subscriptions.resume"
            eventProps={{ subscriptionId: subscription.id }}
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => onAction(subscription, 'resume')}
          >
            <Play size={13} aria-hidden />
            {t.sub_resume}
          </Button>
        )}
        {!canceled && (
          <Button
            eventId="business.subscriptions.cancel"
            eventProps={{ subscriptionId: subscription.id }}
            variant="ghost"
            size="sm"
            loading={busy}
            onClick={() => onAction(subscription, 'cancel')}
          >
            <Ban size={13} aria-hidden />
            {t.sub_cancel}
          </Button>
        )}
      </div>
    </li>
  );
}

// ─── Estados ───────────────────────────────────────────────────────────────

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-[220px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
      <div className="h-[240px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
    </div>
  );
}
