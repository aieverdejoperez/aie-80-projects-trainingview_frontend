// figma-frame: R032
// billing-view.tsx — visual PURO de business/billing. Recibe BillingViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { Button } from '@/shared/ui';
import { Card } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { BusinessInvoice, InvoiceStatus } from '../api/contracts/business-invoices.contract';
import type { BillingViewProps } from './billing-view-props';

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Borrador',
  sent: 'Enviada',
  paid: 'Pagada',
  overdue: 'Vencida',
};

const STATUS_TONE: Record<InvoiceStatus, 'success' | 'neutral' | 'primary' | 'danger'> = {
  draft: 'neutral',
  sent: 'primary',
  paid: 'success',
  overdue: 'danger',
};

/** Formatea céntimos enteros a moneda local es-ES. */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

/** Fecha ISO UTC → dd/mm/aaaa local. */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function BillingView({ invoices, loading, error, onCreate }: BillingViewProps) {
  return (
    <div
      data-page-id="PAGE-R032-business-billing"
      data-figma-frame="R032"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
              Negocio
            </span>
            <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
              R032
            </span>
          </div>
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            Facturación
          </h2>
          <p className="text-[14px] text-[color:var(--color-text-muted)]">
            Facturas emitidas a tus clientes: estado, importe y vencimientos.
          </p>
        </div>
        <Button eventId="business.invoices.create" size="sm" onClick={onCreate}>
          Nueva factura
        </Button>
      </header>

      {loading ? (
        <BillingSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar las facturas. Reintenta en unos segundos.
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no has emitido ninguna factura.
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[color:var(--color-border)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Cliente
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Estado
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Importe
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Emitida
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Vence
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <InvoiceRow key={invoice.id} invoice={invoice} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function InvoiceRow({ invoice }: { invoice: BusinessInvoice }) {
  return (
    <tr className="border-b border-[color:var(--color-border-soft)] last:border-b-0">
      <td className="px-4 py-3 font-medium text-[color:var(--color-text)]">{invoice.clientName}</td>
      <td className="px-4 py-3">
        <Pill tone={STATUS_TONE[invoice.status]} variant="outline">
          {STATUS_LABEL[invoice.status]}
        </Pill>
      </td>
      <td className="px-4 py-3 text-right font-semibold text-[color:var(--color-text-strong)]">
        {formatMoney(invoice.amountCents, invoice.currency)}
      </td>
      <td className="px-4 py-3 text-[color:var(--color-text-muted)]">
        {formatDate(invoice.issuedAtUtc)}
      </td>
      <td className="px-4 py-3 text-[color:var(--color-text-muted)]">
        {formatDate(invoice.dueAtUtc)}
      </td>
    </tr>
  );
}

function BillingSkeleton() {
  return (
    <div className="flex flex-col gap-px overflow-hidden rounded-xl border border-[color:var(--color-border-soft)]">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-[52px] animate-pulse bg-[color:var(--color-surface-muted)]" />
      ))}
    </div>
  );
}
