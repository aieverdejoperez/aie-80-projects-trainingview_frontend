'use client';

// figma-frame: /business/billing
// billing-view.tsx — visual PURO de business/billing. Recibe BillingViewProps;
// NO importa api/ (B8, solo type-only del contrato).
//
// Qué estaba mal:
//
// · LA TABLA NO SUMABA. Cinco filas de importes sueltos y ninguna respuesta a la única
//   pregunta que se hace al abrir facturación: cuánto he cobrado, cuánto me deben y cuánto
//   está vencido. Ahora eso va en la cinta de arriba, sumado de las MISMAS filas de abajo.
// · NO SE PODÍA FILTRAR. Con veinte facturas, encontrar las vencidas era leerlas todas.
// · UNA FACTURA VENCIDA SE VEÍA IGUAL DE URGENTE QUE UNA PAGADA: las dos con una píldora
//   de color. Ahora las chapas son neutras con un punto de estado, y el rojo se reserva a
//   lo único que exige actuar hoy — lo vencido, con los días de retraso escritos.
//
// El filtro es estado local del view: no cambia datos ni URL, sólo qué filas se ven de las
// que ya han llegado. Por eso no sube al container.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { BusinessInvoice, InvoiceStatus } from '../api/contracts/business-invoices.contract';
import type { BillingViewProps } from './billing-view-props';

type BillingDict = BusinessDict['billing'];

const STATUS_ORDER: InvoiceStatus[] = ['overdue', 'sent', 'paid', 'draft'];

/** Punto de estado. Sólo lo vencido es rojo: es lo único sobre lo que hay que actuar. */
const STATUS_DOT: Record<InvoiceStatus, string> = {
  draft: 'var(--color-label)',
  sent: 'var(--color-info)',
  paid: 'var(--color-success)',
  overdue: 'var(--color-danger)',
};

function statusLabel(status: InvoiceStatus, t: BillingDict): string {
  if (status === 'draft') return t.status_draft;
  if (status === 'sent') return t.status_sent;
  if (status === 'paid') return t.status_paid;
  return t.status_overdue;
}

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Días transcurridos desde el vencimiento. Negativo o cero = aún no ha vencido. */
function daysOverdue(iso: string, now: Date): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000);
}

export function BillingView({ invoices, loading, error, onCreate }: BillingViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).billing;
  const [filter, setFilter] = useState<InvoiceStatus | null>(null);

  // `now` se fija una vez por render: dos filas del mismo render no pueden cruzar la
  // medianoche y decir días de retraso distintos.
  const [now] = useState(() => new Date());

  const currency = invoices[0]?.currency ?? 'EUR';
  const totals = invoices.reduce(
    (acc, inv) => {
      if (inv.status === 'paid') acc.collected += inv.amountCents;
      else if (inv.status === 'overdue') acc.overdue += inv.amountCents;
      else if (inv.status === 'sent') acc.pending += inv.amountCents;
      return acc;
    },
    { collected: 0, pending: 0, overdue: 0 },
  );

  const counts = invoices.reduce<Record<string, number>>((acc, inv) => {
    acc[inv.status] = (acc[inv.status] ?? 0) + 1;
    return acc;
  }, {});

  const visible = filter ? invoices.filter((i) => i.status === filter) : invoices;

  return (
    <div
      data-page-id="PAGE-R032-business-billing"
      data-figma-frame="R032"
      className="flex flex-col gap-5"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <p className="text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
        </div>
        <button
          type="button"
          data-event-id="business.invoices.create"
          onClick={onCreate}
          className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
        >
          <Plus size={17} strokeWidth={2.2} />
          {t.new_invoice}
        </button>
      </header>

      {loading ? (
        <BillingSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : invoices.length === 0 ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-border)] sm:grid-cols-3">
            <Total label={t.summary_collected} value={formatMoney(totals.collected, currency)} />
            <Total label={t.summary_pending} value={formatMoney(totals.pending, currency)} />
            <Total
              label={t.summary_overdue}
              value={formatMoney(totals.overdue, currency)}
              tone={totals.overdue > 0 ? 'var(--color-danger)' : undefined}
            />
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <FilterChip
              active={filter === null}
              label={t.filter_all}
              count={invoices.length}
              onClick={() => setFilter(null)}
            />
            {STATUS_ORDER.filter((s) => (counts[s] ?? 0) > 0).map((status) => (
              <FilterChip
                key={status}
                active={filter === status}
                label={statusLabel(status, t)}
                count={counts[status] ?? 0}
                dot={STATUS_DOT[status]}
                onClick={() => setFilter(filter === status ? null : status)}
              />
            ))}
          </div>

          {visible.length === 0 ? (
            <Notice>{t.empty_filtered}</Notice>
          ) : (
            <div className="overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[color:var(--color-border)] font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        {t.col_client}
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        {t.col_status}
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                        {t.col_amount}
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        {t.col_issued}
                      </th>
                      <th scope="col" className="px-4 py-2.5 font-semibold">
                        {t.col_due}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((invoice) => (
                      <InvoiceRow key={invoice.id} invoice={invoice} now={now} t={t} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Total({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-[color:var(--color-surface)] px-4 py-3">
      <dt className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </dt>
      <dd
        className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none text-[color:var(--color-text-strong)]"
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </dd>
    </div>
  );
}

function FilterChip({
  active,
  label,
  count,
  dot,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  dot?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      data-event-id="business.invoices.filter"
      onClick={onClick}
      className={cn(
        'flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
        active
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
      )}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full" style={{ background: dot }} />}
      {label}
      <span className="font-mono text-2xs tabular-nums opacity-70">{count}</span>
    </button>
  );
}

function InvoiceRow({
  invoice,
  now,
  t,
}: {
  invoice: BusinessInvoice;
  now: Date;
  t: BillingDict;
}) {
  const late = invoice.status === 'overdue' ? daysOverdue(invoice.dueAtUtc, now) : 0;

  return (
    <tr className="border-b border-[color:var(--color-border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--color-surface-inset)]">
      <td className="px-4 py-2.5 text-[13px] font-bold text-[color:var(--color-text-strong)]">
        {invoice.clientName}
      </td>
      <td className="px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          <span
            aria-hidden
            className="size-1.5 rounded-full"
            style={{ background: STATUS_DOT[invoice.status] }}
          />
          {statusLabel(invoice.status, t)}
        </span>
      </td>
      <td className="px-4 py-2.5 text-right text-sm font-extrabold text-[color:var(--color-text-strong)]">
        {formatMoney(invoice.amountCents, invoice.currency)}
      </td>
      <td className="px-4 py-2.5 text-xs text-[color:var(--color-text-muted)]">
        {formatDate(invoice.issuedAtUtc)}
      </td>
      <td className="px-4 py-2.5 text-xs text-[color:var(--color-text-muted)]">
        {formatDate(invoice.dueAtUtc)}
        {late > 0 && (
          <span className="ml-2 font-bold text-[color:var(--color-danger)]">
            +{late} {t.overdue_days}
          </span>
        )}
      </td>
    </tr>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function BillingSkeleton() {
  return (
    <div className="flex flex-col gap-px overflow-hidden rounded-[16px] border border-[color:var(--color-border)]">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-[52px] animate-pulse bg-[color:var(--color-surface-inset)]" />
      ))}
    </div>
  );
}
