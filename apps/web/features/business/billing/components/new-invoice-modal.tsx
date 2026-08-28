'use client';

// new-invoice-modal.tsx — emitir una factura. R032.
//
// "Nueva factura" era un botón sin nada detrás: abría la analítica y se quedaba ahí. No
// se podía elegir a quién se factura, ni traer un servicio del catálogo, ni decir si el
// cobro es único o recurrente. Este modal es ese flujo, y pide exactamente las cuatro
// decisiones que tiene emitir una factura: a quién, por qué, cada cuánto y cuándo vence.
//
// DOS COSAS QUE NO SON DE ADORNO
//
// · El DESGLOSE se calcula mientras escribes (base, IVA, retención de IRPF, total). Una
//   factura sin desglose visible se emite a ciegas: el coach ve "249 €" y no sabe si eso
//   es lo que cobra o lo que le entra en el banco, que con un 15 % de retención son
//   cuarenta euros de diferencia.
// · BORRADOR y EMITIR son dos botones distintos, no uno. Emitir asigna número de serie y
//   ya no hay marcha atrás: una factura numerada no se edita, se rectifica. El borrador
//   sí se puede tocar y borrar. Meter las dos cosas en un único "Guardar" obliga a
//   adivinar cuál de las dos hiciste.
//
// El catálogo de servicios rellena la línea (concepto, precio y periodicidad) pero se
// puede sobrescribir: hay cobros que no salen del catálogo y no por eso dejan de existir.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { BusinessClient } from '../../clients/api/contracts/business-clients.contract';
import type { BusinessService } from '../../services/api/contracts/business-services.contract';
import { type InvoiceRecurrence, draftTotals } from '../api/contracts/invoice-draft.contract';
import type { NewInvoiceSubmit } from './billing-view-props';

type BillingDict = BusinessDict['billing'];

const RECURRENCES: InvoiceRecurrence[] = ['one_off', 'monthly', 'quarterly', 'yearly'];
/** Tipos de IVA vigentes en España. No es una lista libre: son los que existen. */
const VAT_RATES = [21, 10, 4, 0];
/** Retención de IRPF habitual del autónomo. 0 = sociedad o cliente extranjero. */
const WITHHOLDING_RATES = [0, 7, 15];

function recurrenceLabel(value: InvoiceRecurrence, t: BillingDict): string {
  if (value === 'monthly') return t.recurrence_monthly;
  if (value === 'quarterly') return t.recurrence_quarterly;
  if (value === 'yearly') return t.recurrence_yearly;
  return t.recurrence_one_off;
}

function euros(cents: number): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
  });
}

export interface NewInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: BusinessClient[];
  services: BusinessService[];
  submitting: boolean;
  submitError: boolean;
  onSubmit: (draft: NewInvoiceSubmit) => void;
}

export function NewInvoiceModal({
  open,
  onOpenChange,
  clients,
  services,
  submitting,
  submitError,
  onSubmit,
}: NewInvoiceModalProps) {
  const t = useDict(BUSINESS_DICTIONARIES).billing;

  const [clientId, setClientId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [concept, setConcept] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);
  const [vatRate, setVatRate] = useState(21);
  const [withholdingRate, setWithholdingRate] = useState(15);
  const [recurrence, setRecurrence] = useState<InvoiceRecurrence>('one_off');
  const [dueInDays, setDueInDays] = useState(14);
  const [notes, setNotes] = useState('');

  // Al abrir se limpia: si no, la segunda factura arrastra los datos de la primera y se
  // emite a quien no toca sin que se note.
  useEffect(() => {
    if (!open) return;
    setClientId(clients[0]?.id ?? '');
    setServiceId('');
    setConcept('');
    setQuantity(1);
    setUnitPrice(0);
    setVatRate(21);
    setWithholdingRate(15);
    setRecurrence('one_off');
    setDueInDays(14);
    setNotes('');
  }, [open, clients]);

  /** Elegir un servicio rellena la línea; a partir de ahí se puede tocar todo. */
  const pickService = (id: string) => {
    setServiceId(id);
    const service = services.find((s) => s.id === id);
    if (!service) return;
    setConcept(service.name);
    setUnitPrice(service.priceCents / 100);
    setRecurrence(service.billingPeriod === 'one_time' ? 'one_off' : service.billingPeriod);
  };

  const unitPriceCents = Math.round(unitPrice * 100);
  const lines = useMemo(
    () => [
      {
        serviceId: serviceId || null,
        description: concept.trim(),
        quantity,
        unitPriceCents,
        vatRate,
      },
    ],
    [serviceId, concept, quantity, unitPriceCents, vatRate],
  );
  const totals = draftTotals(lines, withholdingRate);

  const valid = clientId !== '' && concept.trim() !== '' && quantity > 0 && unitPriceCents > 0;

  const submit = (issue: boolean) => {
    if (!valid || submitting) return;
    onSubmit({
      clientId,
      lines,
      recurrence,
      withholdingRate,
      dueInDays,
      notes: notes || null,
      issue,
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm" />
        <Dialog.Content
          data-component-id="CMP-R032-NewInvoiceModal"
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[min(620px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-6 py-4">
            <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
              {t.new_invoice}
            </Dialog.Title>
            <Dialog.Close
              aria-label={t.close}
              className="flex size-8 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              <X size={17} strokeWidth={2.2} />
            </Dialog.Close>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
            {/* EMITIR UNA FACTURA SON CUATRO DECISIONES, no diez campos: a quien, que
                le cobras, cada cuanto y cuando vence. Sin agrupar era una lista de
                nueve cajas grises identicas y no se distinguia ninguna. */}
            <Bloque titulo="A quién">
              <Field label={t.form_client}>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className={selectClass}
                >
                  {clients.length === 0 && <option value="">{t.form_no_clients}</option>}
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </Field>
            </Bloque>

            <Bloque titulo="Qué le cobras">
              <Field label={t.form_service} hint={t.form_service_hint}>
                <select
                  value={serviceId}
                  onChange={(e) => pickService(e.target.value)}
                  className={selectClass}
                >
                  <option value="">{t.form_service_none}</option>
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} · {euros(service.priceCents)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={t.form_concept}>
                <input
                  type="text"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder={t.form_concept_placeholder}
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label={t.form_quantity}>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className={inputClass}
                  />
                </Field>
                <Field label={t.form_unit_price}>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value)))}
                    className={inputClass}
                  />
                </Field>
                <Field label={t.form_vat}>
                  <select
                    value={vatRate}
                    onChange={(e) => setVatRate(Number(e.target.value))}
                    className={selectClass}
                  >
                    {VAT_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate} %
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t.form_withholding}>
                  <select
                    value={withholdingRate}
                    onChange={(e) => setWithholdingRate(Number(e.target.value))}
                    className={selectClass}
                  >
                    {WITHHOLDING_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate} %
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </Bloque>

            <Bloque titulo="Cuándo se cobra">
              <Field label={t.form_recurrence} hint={t.form_recurrence_hint}>
                <div className="flex flex-wrap gap-1.5">
                  {RECURRENCES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={recurrence === value}
                      data-event-id="business.invoices.create"
                      onClick={() => setRecurrence(value)}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        recurrence === value
                          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                          : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                      )}
                    >
                      {recurrenceLabel(value, t)}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label={t.form_due}>
                <select
                  value={dueInDays}
                  onChange={(e) => setDueInDays(Number(e.target.value))}
                  className={selectClass}
                >
                  {[0, 7, 14, 30, 60].map((days) => (
                    <option key={days} value={days}>
                      {days === 0 ? t.form_due_now : `${days} ${t.form_due_days}`}
                    </option>
                  ))}
                </select>
              </Field>
            </Bloque>

            <Bloque titulo="Para el cliente">
              <Field label={t.form_notes}>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className={cn(inputClass, 'resize-none')}
                />
              </Field>
            </Bloque>

            {/* EL DESGLOSE MANDA. Iba en `text-xs` dentro de una caja gris al final,
                como una nota al pie, y es lo unico que se mira antes de pulsar: con un
                15 % de retencion hay cuarenta euros entre lo que cobras y lo que te
                entra. Ahora ocupa lo que pesa. */}
            <dl className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-inset)] px-4 py-3.5 text-sm">
              <Row label={t.totals_subtotal} value={euros(totals.subtotalCents)} />
              <Row label={`${t.totals_vat} (${vatRate} %)`} value={euros(totals.vatCents)} />
              {withholdingRate > 0 && (
                <Row
                  label={`${t.totals_withholding} (${withholdingRate} %)`}
                  value={`− ${euros(totals.withholdingCents)}`}
                />
              )}
              <div className="mt-1 flex items-baseline justify-between border-t border-[color:var(--color-border)] pt-2">
                <dt className="text-sm font-extrabold text-[color:var(--color-text-strong)]">
                  {t.totals_total}
                </dt>
                <dd className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
                  {euros(totals.totalCents)}
                </dd>
              </div>
            </dl>

            {submitError && (
              <p
                role="alert"
                className="rounded-[var(--radius-md)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[color:var(--color-danger-strong)]"
              >
                {t.form_error}
              </p>
            )}
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-inset)]/50 px-6 py-4">
            <span className="mr-auto text-2xs text-[color:var(--color-text-muted)]">
              {t.form_issue_hint}
            </span>
            <button
              type="button"
              disabled={!valid || submitting}
              data-event-id="business.invoices.create"
              onClick={() => submit(false)}
              className="rounded-full border border-[color:var(--color-border)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.form_save_draft}
            </button>
            <button
              type="button"
              disabled={!valid || submitting}
              data-event-id="business.invoices.create"
              onClick={() => submit(true)}
              className="rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t.form_submitting : t.form_issue}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// El campo, con el foco en LIMA y no en gris. El foco es lo unico que le dice a quien
// navega con teclado donde esta, y un gris sobre otro gris no lo dice.
const inputClass =
  'w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none transition-[border-color] focus-visible:border-[color:var(--color-primary)]';
const selectClass = inputClass;

/**
 * Un grupo de campos con su titulo.
 *
 * No es decoracion: los nueve campos responden a CUATRO preguntas, y apilados sin separar
 * no se distinguia cual era cual. El hilo lima a la izquierda es el mismo recurso que usan
 * los encabezados de seccion del resto de la aplicacion, para que esto no parezca otra
 * cosa.
 */
function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span
          className="h-3.5 w-[3px] shrink-0 rounded-full bg-[color:var(--color-primary)]"
          aria-hidden="true"
        />
        <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-strong)]">
          {titulo}
        </h3>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      {/* El rotulo, LEGIBLE. Iba en mono, versalitas de 10 px y gris claro: nueve
          campos con ese rotulo se leen como una lista de codigos, no como las
          preguntas que son. */}
      <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{label}</span>
      {children}
      {hint && <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>}
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[color:var(--color-text-muted)]">{label}</dt>
      <dd className="font-semibold text-[color:var(--color-text-strong)]">{value}</dd>
    </div>
  );
}
