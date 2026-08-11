'use client';

// figma-frame: /business/billing
// billing-view.tsx — visual PURO de FACTURACIÓN. Recibe BillingViewProps;
// NO importa runtime de api/ (B8, sólo type-only del contrato).
//
// QUÉ FALTABA: VER LA FACTURA.
//
// La pantalla listaba filas —cliente, estado, importe, fechas— y ahí se acababa. No había
// forma de abrir una factura y leerla: ni número, ni líneas, ni impuestos, ni las partes.
// Y sin eso la pantalla no sirve para lo que existe la facturación, que es EMITIR UN
// DOCUMENTO. Ahora cada fila abre el documento completo.
//
// POR QUÉ UN PANEL LATERAL Y NO UN MODAL
//
// Trabajar con facturas es COMPARAR: abres la vencida, miras la siguiente, vuelves. Un
// modal apaga la lista y obliga a cerrar y volver a buscar en cada salto; el panel la deja
// a la vista y permite pasar de una factura a otra sin perder el sitio. Además una factura
// es un documento A4 en vertical —alto y estrecho— y encaja en una columna de 560 px mucho
// mejor que en una caja centrada y ancha.
//
// LO QUE NO HAY, Y ES A PROPÓSITO: no existe «borrar factura» ni «editar factura». Una
// factura emitida no se toca; se corrige emitiendo una RECTIFICATIVA que la referencia
// (RD 1619/2012, art. 15). El pie del panel lo dice en letra pequeña para que nadie busque
// el botón que no está.
//
// COLOR: chapas neutras con punto de estado; el rojo sólo en lo vencido y en la retención,
// que resta. El lima, únicamente en el CTA de nueva factura y en el filtro seleccionado.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button, Text } from '@/shared/ui';
import { Download, FileWarning, Plus, Send, Wallet, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import type {
  BusinessInvoice,
  InvoiceStatus,
  PaymentMethod,
} from '../api/contracts/business-invoices.contract';
import type { BillingViewProps, InvoiceAction } from './billing-view-props';

// ─── La factura completa, que el contrato todavía no declara ────────────────
//
// `BusinessInvoice` es el resumen que va en la LISTA. El panel de detalle enseña el
// documento entero —emisor, cliente, líneas y desglose— y eso aún no tiene contrato.
//
// Estaba escrito con `any` en seis campos y con `(detail as any).lines` en el cuerpo de
// la tabla. Una factura es el peor sitio posible para apagar el compilador: si mañana el
// backend manda `unitPrice` en euros donde aquí se lee `unitPriceCents`, nada avisa y el
// documento sale con un importe cien veces menor. Se declara la forma que la pantalla
// pinta, que además es la especificación de lo que hay que pedirle al backend.

/** Emisor o cliente de la factura: los datos fiscales que van en la cabecera. */
interface InvoiceParty {
  name: string;
  taxId: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
}

/** Una línea del documento. Los importes en céntimos, como todo el dinero del producto. */
interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPriceCents: number;
  vatRate: number;
  subtotalCents: number;
}

/** El desglose del pie. Cuadra por contrato y aquí se demuestra. */
interface InvoiceTotals {
  subtotalCents: number;
  vatCents: number;
  withholdingRate: number;
  withholdingCents: number;
  totalCents: number;
}

/** Referencia a otra factura: la que ésta rectifica, o la que rectifica a ésta. */
interface InvoiceReference {
  id: string;
  reference: string;
}

// Lo que el panel de detalle da por seguro va SIN `?`: la pantalla lee `detail.totals`
// y `detail.issuer` directamente, así que declararlos opcionales sólo desplazaría el
// problema a un `?.` en cada línea del documento. Opcional queda lo que de verdad puede
// faltar (una factura sin enviar no tiene `sentAtUtc`).
type BusinessInvoiceDetail = BusinessInvoice & {
  lines: InvoiceLine[];
  totals: InvoiceTotals;
  issuer: InvoiceParty;
  customer: InvoiceParty;
  /** La factura que ésta rectifica, y la que rectifica a ésta. `null` en el caso normal. */
  rectifies: InvoiceReference | null;
  rectifiedBy: InvoiceReference | null;
  items?: InvoiceLine[];
  subtotalCents?: number;
  taxPercent?: number;
  taxCents?: number;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  notes?: string;
  invoiceNumber?: string;
  reference?: string;
  sentAtUtc?: string | null;
  paidAtUtc?: string | null;
};

type BillingDict = BusinessDict['billing'];

const STATUS_ORDER: InvoiceStatus[] = ['overdue', 'sent', 'paid', 'draft'];

/** Punto de estado. Sólo lo vencido es rojo: es lo único sobre lo que hay que actuar hoy. */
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

function methodLabel(method: PaymentMethod, t: BillingDict): string {
  if (method === 'transfer') return t.method_transfer;
  if (method === 'card') return t.method_card;
  if (method === 'direct_debit') return t.method_direct_debit;
  if (method === 'cash') return t.method_cash;
  return t.method_other;
}

/**
 * Dinero de facturación: SIEMPRE con sus dos decimales. Aquí no se redondea a euros —
 * una base imponible de 74,38 € escrita como «74 €» es una factura que no cuadra.
 */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/** Días transcurridos desde el vencimiento. Cero o negativo = aún no ha vencido. */
function daysOverdue(iso: string, now: Date): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000);
}

export function BillingView({
  invoices,
  loading,
  error,
  onCreate,
  selectedInvoiceId,
  onSelectInvoice,
  detail,
  detailLoading,
  detailError,
  pendingAction,
  actionError,
  onInvoiceAction,
  clientFilter,
  onClearClientFilter,
}: BillingViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).billing;
  const [filter, setFilter] = useState<InvoiceStatus | null>(null);

  // `now` se fija una vez: dos filas del mismo render no pueden cruzar la medianoche y
  // decir días de retraso distintos.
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
      className="mx-auto flex w-full max-w-[1440px] flex-col gap-4"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <Text size="sm" tone="muted">
            {t.subtitle}
          </Text>
        </div>
        <Button
          eventId="business.invoices.create"
          variant="primary"
          size="sm"
          onClick={onCreate}
          iconLeft={<Plus size={15} strokeWidth={2.4} />}
        >
          {t.new_invoice}
        </Button>
      </header>

      {/* El filtro por cliente se declara ARRIBA y con su salida al lado. Viene de otra
          pantalla (la ficha del atleta), así que quien llega aquí no ha pulsado nada en
          esta: si no se dice, la lista recortada parece una lista rota. */}
      {clientFilter && (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-3.5 py-2.5">
          <Text size="sm" tone="muted">
            {t.client_filter_label}
          </Text>
          <Text size="sm" weight="bold" tone="strong">
            {clientFilter.name ?? clientFilter.id}
          </Text>
          <Button
            eventId="business.invoices.filter_client_clear"
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={onClearClientFilter}
            iconLeft={<X size={13} strokeWidth={2.4} />}
          >
            {t.client_filter_clear}
          </Button>
        </div>
      )}

      {loading ? (
        <BillingSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : invoices.length === 0 ? (
        <Notice>{clientFilter ? t.empty_client : t.empty}</Notice>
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
                        {t.col_reference}
                      </th>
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
                      <th scope="col" className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((invoice) => (
                      <InvoiceRow
                        key={invoice.id}
                        invoice={invoice}
                        now={now}
                        t={t}
                        selected={invoice.id === selectedInvoiceId}
                        onOpen={() => onSelectInvoice(invoice.id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {selectedInvoiceId !== null && (
        <InvoiceDrawer
          t={t}
          // El contrato de props todavía declara el RESUMEN de factura (`BusinessInvoice`),
          // porque el documento completo no tiene endpoint. El panel pinta el documento,
          // así que la conversión se hace aquí, en un solo sitio y a la vista, en lugar de
          // repartir `as any` por el cuerpo de la tabla.
          detail={detail as BusinessInvoiceDetail | null}
          loading={detailLoading}
          error={detailError}
          pendingAction={pendingAction}
          actionError={actionError}
          onClose={() => onSelectInvoice(null)}
          onAction={(action) => onInvoiceAction(action, selectedInvoiceId)}
        />
      )}
    </div>
  );
}

// ─── Lista ─────────────────────────────────────────────────────────────────

function Total({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-[color:var(--color-surface)] px-4 py-3">
      <dt className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </dt>
      <dd
        className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]"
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

function StatusChip({ status, t }: { status: InvoiceStatus; t: BillingDict }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ background: STATUS_DOT[status] }}
      />
      {statusLabel(status, t)}
    </span>
  );
}

function InvoiceRow({
  invoice,
  now,
  t,
  selected,
  onOpen,
}: {
  invoice: BusinessInvoice;
  now: Date;
  t: BillingDict;
  selected: boolean;
  onOpen: () => void;
}) {
  const late = invoice.status === 'overdue' ? daysOverdue(invoice.dueAtUtc, now) : 0;

  return (
    <tr
      className={cn(
        'border-b border-[color:var(--color-border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--color-surface-inset)]',
        selected && 'bg-[color:var(--color-primary-soft)]',
      )}
    >
      <td className="px-4 py-2.5">
        <span className="flex flex-col">
          <span className="font-mono font-medium text-[color:var(--color-text-strong)]">
            {invoice.id}
          </span>
        </span>
      </td>
      <td className="px-4 py-2.5 text-[13px] font-bold text-[color:var(--color-text-strong)]">
        {invoice.clientName}
      </td>
      <td className="px-4 py-2.5">
        <StatusChip status={invoice.status} t={t} />
      </td>
      <td
        className="px-4 py-2.5 text-right text-sm font-extrabold tabular-nums"
        style={{
          // Un abono (rectificativa) resta: se lee al instante por el color y el signo.
          color: invoice.amountCents < 0 ? 'var(--color-text-faint)' : 'var(--color-text-strong)',
        }}
      >
        {formatMoney(invoice.amountCents, invoice.currency)}
      </td>
      <td className="px-4 py-2.5 text-xs tabular-nums text-[color:var(--color-text-muted)]">
        {formatDate(invoice.issuedAtUtc)}
      </td>
      <td className="px-4 py-2.5 text-xs tabular-nums text-[color:var(--color-text-muted)]">
        {formatDate(invoice.dueAtUtc)}
        {late > 0 && (
          <span className="ml-2 font-bold text-[color:var(--color-danger)]">
            {`+${late} ${t.overdue_days}`}
          </span>
        )}
      </td>
      <td className="px-4 py-2.5 text-right">
        <Button
          eventId="business.invoices.open"
          eventProps={{ invoiceId: invoice.id }}
          variant="ghost"
          size="sm"
          onClick={onOpen}
        >
          {t.open}
        </Button>
      </td>
    </tr>
  );
}

// ─── Panel de detalle: la factura ──────────────────────────────────────────

function InvoiceDrawer({
  t,
  detail,
  loading,
  error,
  pendingAction,
  actionError,
  onClose,
  onAction,
}: {
  t: BillingDict;
  detail: BusinessInvoiceDetail | null;
  loading: boolean;
  error: boolean;
  pendingAction: InvoiceAction | null;
  actionError: boolean;
  onClose: () => void;
  onAction: (action: InvoiceAction) => void;
}) {
  // Escape cierra el panel: es un diálogo, y un diálogo del que sólo se sale con el ratón
  // es un diálogo mal hecho.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={t.close}
        data-event-id="business.invoices.close"
        onClick={onClose}
        className="absolute inset-0 bg-[color:var(--color-text-strong)]/25"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        className="relative flex h-full w-full max-w-[580px] flex-col border-l border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xl"
      >
        {loading ? (
          <div className="flex flex-1 flex-col gap-3 p-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-[10px] bg-[color:var(--color-surface-inset)]"
              />
            ))}
          </div>
        ) : error || detail === null ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <Notice>{t.detail_error}</Notice>
          </div>
        ) : (
          <InvoiceDocument
            t={t}
            detail={detail}
            pendingAction={pendingAction}
            actionError={actionError}
            onClose={onClose}
            onAction={onAction}
          />
        )}
      </aside>
    </div>
  );
}

function InvoiceDocument({
  t,
  detail,
  pendingAction,
  actionError,
  onClose,
  onAction,
}: {
  t: BillingDict;
  detail: BusinessInvoiceDetail;
  pendingAction: InvoiceAction | null;
  actionError: boolean;
  onClose: () => void;
  onAction: (action: InvoiceAction) => void;
}) {
  const { totals, currency } = detail;
  // Qué se puede hacer con este documento AHORA. Se decide una vez, aquí, y los botones
  // se limitan a obedecer: así no hay dos sitios que puedan discrepar sobre si una
  // factura pagada admite un cobro más.
  const canSend = detail.status === 'draft';
  const canCollect = detail.status === 'sent' || detail.status === 'overdue';
  const canDownload = detail.status !== 'draft';
  const canRectify = detail.status !== 'draft';

  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border)] px-6 py-4">
        <div className="flex flex-col gap-1">
          <span className="font-[family-name:var(--font-display)] text-xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {detail.reference}
          </span>
          <span className="flex items-center gap-2">
            <StatusChip status={detail.status} t={t} />
            {detail.status === 'paid' && detail.paymentMethod && (
              <p className="flex items-center gap-2">{methodLabel(detail.paymentMethod, t)}</p>
            )}
            <span className="text-2xs text-[color:var(--color-label)]">{t.detail_hint}</span>
          </span>
        </div>
        <Button
          eventId="business.invoices.close"
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label={t.close}
        >
          <X size={16} aria-hidden />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {/* Cadena de rectificación: si este documento corrige o ha sido corregido, se
            dice ARRIBA. Leer una factura anulada sin saberlo es un error caro. */}
        {(detail.rectifies !== null || detail.rectifiedBy !== null) && (
          <p
            className="mb-4 flex items-start gap-2 rounded-[10px] px-3 py-2 text-xs"
            style={{ background: 'var(--color-warn-soft)', color: 'var(--color-text-strong)' }}
          >
            <FileWarning size={14} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              {detail.rectifies !== null
                ? `${t.rectifies_note} ${detail.rectifies.reference}`
                : `${t.rectified_by_note} ${detail.rectifiedBy?.reference ?? ''}`}
            </span>
          </p>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Party label={t.party_issuer} party={detail.issuer} t={t} />
          <div className="flex flex-col gap-0.5 text-right">
            <span className="text-xs text-[color:var(--color-text-faint)]">
              {t.issued_on} {formatDate(detail.issuedAtUtc)}
            </span>
          </div>
          <Party label={t.party_customer} party={detail.customer} t={t} />
        </div>

        <dl className="mt-4 grid grid-cols-4 gap-2 border-y border-[color:var(--color-border-soft)] py-3">
          <DateCell label={t.issued_on} value={formatDate(detail.issuedAtUtc)} />
          <DateCell label={t.due_on} value={formatDate(detail.dueAtUtc)} />
          <DateCell
            label={t.sent_on}
            value={detail.sentAtUtc ? formatDate(detail.sentAtUtc) : DASH}
          />
          <DateCell
            label={t.paid_on}
            value={detail.paidAtUtc ? formatDate(detail.paidAtUtc) : DASH}
          />
        </dl>

        {/* Líneas */}
        <table className="mt-4 w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[color:var(--color-border)] font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
              <th scope="col" className="py-2 font-bold">
                {t.line_concept}
              </th>
              <th scope="col" className="py-2 text-right font-bold">
                {t.line_qty}
              </th>
              <th scope="col" className="py-2 text-right font-bold">
                {t.line_unit}
              </th>
              <th scope="col" className="py-2 text-right font-bold">
                {t.line_vat}
              </th>
              <th scope="col" className="py-2 text-right font-bold">
                {t.line_subtotal}
              </th>
            </tr>
          </thead>
          <tbody>
            {(detail.lines ?? []).map((line) => (
              <tr key={line.id} className="border-b border-[color:var(--color-border-soft)]">
                <td className="py-2 pr-2 text-xs text-[color:var(--color-text-strong)]">
                  {line.description}
                </td>
                <td className="py-2 text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
                  {line.quantity.toLocaleString('es-ES')}
                </td>
                <td className="py-2 pl-2 text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
                  {formatMoney(line.unitPriceCents, currency)}
                </td>
                <td className="py-2 pl-2 text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
                  {`${line.vatRate} %`}
                </td>
                <td className="py-2 pl-2 text-right text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
                  {formatMoney(line.subtotalCents, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Desglose. Cuadra por contrato (el schema lo verifica), y aquí se demuestra. */}
        <dl className="ml-auto mt-4 flex w-[280px] flex-col gap-1.5">
          <TotalRow label={t.totals_subtotal} value={formatMoney(totals.subtotalCents, currency)} />
          <TotalRow label={t.totals_vat} value={formatMoney(totals.vatCents, currency)} />
          {totals.withholdingRate > 0 && (
            <TotalRow
              label={`${t.totals_withholding} (${totals.withholdingRate} %)`}
              value={`−${formatMoney(totals.withholdingCents, currency)}`}
              tone="var(--color-danger)"
            />
          )}
          <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-[color:var(--color-text-strong)] pt-2">
            <dt className="text-xs font-extrabold uppercase tracking-wide text-[color:var(--color-text-strong)]">
              {t.totals_total}
            </dt>
            <dd className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
              {formatMoney(totals.totalCents, currency)}
            </dd>
          </div>
        </dl>

        {detail.paymentMethod && (
          <p className="mt-5 flex items-center gap-2 rounded-[10px] bg-[color:var(--color-surface-inset)] px-3 py-2 text-xs text-[color:var(--color-text-muted)]">
            <Wallet size={13} aria-hidden />
            <span className="font-semibold text-[color:var(--color-text-strong)]">
              {t.payment_method}
            </span>
            {`${methodLabel(detail.paymentMethod, t)}${
              detail.paymentReference ? ` · ${detail.paymentReference}` : ''
            }`}
          </p>
        )}

        {detail.notes !== null && (
          <div className="mt-4 flex flex-col gap-1">
            <span className="font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
              {t.notes_title}
            </span>
            <Text size="xs" tone="muted">
              {detail.notes}
            </Text>
          </div>
        )}

        <p className="mt-5 border-t border-[color:var(--color-border-soft)] pt-3 text-3xs leading-relaxed text-[color:var(--color-text-faint)]">
          {t.no_delete_note}
        </p>
      </div>

      <footer className="flex flex-col gap-2 border-t border-[color:var(--color-border)] px-6 py-4">
        {actionError && (
          <p
            role="alert"
            className="rounded-[8px] px-2 py-1.5 text-xs"
            style={{ background: 'var(--color-danger-soft)', color: 'var(--color-danger)' }}
          >
            {t.action_error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {canDownload && (
            <Button
              eventId="business.invoices.download"
              eventProps={{ invoiceId: detail.id }}
              variant="secondary"
              size="sm"
              loading={pendingAction === 'download'}
              onClick={() => onAction('download')}
              iconLeft={<Download size={14} aria-hidden />}
            >
              {t.action_download}
            </Button>
          )}
          {canSend && (
            <Button
              eventId="business.invoices.send"
              eventProps={{ invoiceId: detail.id }}
              variant="primary"
              size="sm"
              loading={pendingAction === 'send'}
              onClick={() => onAction('send')}
              iconLeft={<Send size={14} aria-hidden />}
            >
              {t.action_send}
            </Button>
          )}
          {canCollect && (
            <Button
              eventId="business.invoices.mark_paid"
              eventProps={{ invoiceId: detail.id }}
              variant="primary"
              size="sm"
              loading={pendingAction === 'mark_paid'}
              onClick={() => onAction('mark_paid')}
              iconLeft={<Wallet size={14} aria-hidden />}
            >
              {t.action_mark_paid}
            </Button>
          )}
          {canRectify && (
            <Button
              eventId="business.invoices.rectify"
              eventProps={{ invoiceId: detail.id }}
              variant="ghost"
              size="sm"
              loading={pendingAction === 'rectify'}
              onClick={() => onAction('rectify')}
            >
              {t.action_rectify}
            </Button>
          )}
        </div>
      </footer>
    </>
  );
}

/** Guion largo para los campos todavía sin valor. */
const DASH = '—';

function Party({
  label,
  party,
  t,
}: {
  label: string;
  party: BusinessInvoiceDetail['issuer'];
  t: BillingDict;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </span>
      <span className="text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
        {party.name}
      </span>
      <span className="text-2xs text-[color:var(--color-text-muted)]">
        {`${t.tax_id} ${party.taxId}`}
      </span>
      <span className="text-2xs leading-tight text-[color:var(--color-text-muted)]">
        {party.address}
      </span>
      <span className="text-2xs leading-tight text-[color:var(--color-text-muted)]">
        {`${party.postalCode} ${party.city} (${party.country})`}
      </span>
    </div>
  );
}

function DateCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </dt>
      <dd className="text-xs font-semibold tabular-nums text-[color:var(--color-text-strong)]">
        {value}
      </dd>
    </div>
  );
}

function TotalRow({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-[color:var(--color-text-muted)]">{label}</dt>
      <dd
        className="text-xs font-bold tabular-nums"
        style={{ color: tone ?? 'var(--color-text-strong)' }}
      >
        {value}
      </dd>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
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
