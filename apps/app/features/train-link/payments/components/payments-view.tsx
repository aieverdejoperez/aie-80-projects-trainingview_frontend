'use client';

// figma-frame: /train-link/payments
// payments-view.tsx — visual PURO de train-link/payments (pagos + saldo del coach).
// Display-only. Recibe PaymentsViewProps; NO importa api/ (B8). v0
// estructura-antes-de-mockup.

import { Card, CardBody, Icon, Pill, Text } from '@/shared/ui';
import type { Payment, PaymentStatus } from '../api/contracts/payments.contract';
import type { PaymentsViewProps } from './payments-view-props';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

const STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: 'Pendiente',
  paid: 'Cobrado',
  failed: 'Fallido',
  refunded: 'Reembolsado',
};

const STATUS_TONE: Record<PaymentStatus, 'primary' | 'neutral' | 'success' | 'danger'> = {
  pending: 'neutral',
  paid: 'success',
  failed: 'danger',
  refunded: 'neutral',
};

export function PaymentsView({
  payments,
  balanceCents,
  currency,
  loading,
  error,
}: PaymentsViewProps) {
  return (
    <div data-page-id="PAGE-R039-payments" data-figma-frame="R039" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Train-Link
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R039
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong">
          Pagos
        </Text>
        <Text size="sm" tone="muted">
          Historial de cobros derivados de tus contratos y saldo disponible.
        </Text>
      </header>

      {!loading && !error ? (
        <Card>
          <CardBody className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                <Icon name="pay" size={20} />
              </span>
              <Text size="sm" tone="muted">
                Saldo disponible
              </Text>
            </div>
            <Text as="span" size="xl" weight="semibold" tone="strong">
              {formatMoney(balanceCents, currency)}
            </Text>
          </CardBody>
        </Card>
      ) : null}

      {loading ? (
        <PaymentsSkeleton />
      ) : error ? (
        <EmptyBox>No se pudieron cargar los pagos. Reintenta en unos segundos.</EmptyBox>
      ) : payments.length === 0 ? (
        <EmptyBox>Aún no tienes pagos registrados.</EmptyBox>
      ) : (
        <ul className="flex flex-col gap-3">
          {payments.map((payment) => (
            <li key={payment.id}>
              <PaymentItem payment={payment} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PaymentItem({ payment }: { payment: Payment }) {
  return (
    <Card>
      <CardBody className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Text as="span" weight="semibold" truncate className="text-base">
              {formatMoney(payment.amountCents, payment.currency)}
            </Text>
            <Pill tone={STATUS_TONE[payment.status]} variant="outline">
              {STATUS_LABEL[payment.status]}
            </Pill>
          </div>
          <Text size="sm" tone="muted" className="mt-0.5">
            Comisión {formatMoney(payment.feeCents, payment.currency)}
          </Text>
        </div>
      </CardBody>
    </Card>
  );
}

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function PaymentsSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[76px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
