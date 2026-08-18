'use client';

// subscribe-modal.tsx — contratarle un servicio a un cliente. R030 (ficha).
//
// El modelo de suscripciones existía desde hace tiempo —contrato, mock y test incluidos— y
// NINGUNA interfaz lo usaba: se podía pausar, reanudar y cancelar por API, pero no había
// una sola pantalla desde la que hacerlo. Este es el gesto que faltaba, y no es uno más:
// es el que convierte un contacto en un cliente que paga. Hasta que alguien contrata algo,
// la cartera es una agenda.
//
// LAS CUATRO DECISIONES QUE TIENE CONTRATAR
//
//  1. QUÉ servicio. Del catálogo, y sólo los que están a la venta: ofrecer aquí un servicio
//     archivado sería contradecir la decisión de archivarlo.
//  2. CUÁNTO. Por defecto el precio de catálogo. Si se pacta menos hay que decir POR QUÉ:
//     el schema exige que un precio por debajo del catálogo declare el descuento que lo
//     explica, para que no quede una rebaja que dentro de un año nadie sepa justificar.
//  3. CÓMO se cobra. Y aquí hay una regla que no es cosmética: una transferencia y el
//     efectivo NO se cobran solos. El formulario lo impone —igual que el schema— porque
//     marcarlos como automáticos haría que el Resumen prometiera cobros que nadie va a
//     hacer, y el descuadre aparecería a fin de mes.
//  4. CUÁNDO el primer cargo.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { useEffect, useMemo, useState } from 'react';
import type { BusinessService } from '../../services/api/contracts/business-services.contract';
import type {
  SubscriptionPaymentMethod,
  SubscriptionsResponse,
} from '../../subscriptions/api/contracts/business-subscriptions.contract';
import { ChoiceGroup, Field, FormModal, FormNotice, fieldInputClass } from '../../ui/form-modal';

type ClientsDict = BusinessDict['clients'];

const METHODS: SubscriptionPaymentMethod[] = ['direct_debit', 'card', 'transfer', 'cash'];

/** Sólo la domiciliación y la tarjeta se cobran solas. Lo mismo que exige el schema. */
function canBeAutomatic(method: SubscriptionPaymentMethod): boolean {
  return method === 'direct_debit' || method === 'card';
}

function methodLabel(method: SubscriptionPaymentMethod, t: ClientsDict): string {
  if (method === 'direct_debit') return t.method_direct_debit;
  if (method === 'card') return t.method_card;
  if (method === 'transfer') return t.method_transfer;
  return t.method_cash;
}

function euros(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

/** Fecha de hoy en `YYYY-MM-DD`, para sembrar el campo de primer cargo. */
function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface SubscribeSubmit {
  serviceId: string;
  agreedPriceCents: number;
  /** Motivo del descuento, o null si se cobra el precio de catálogo. */
  discountReason: string | null;
  method: SubscriptionPaymentMethod;
  automatic: boolean;
  firstChargeAtUtc: string;
}

export interface SubscribeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientName: string;
  services: BusinessService[];
  /** Suscripciones que el cliente ya tiene: no se contrata dos veces lo mismo. */
  existing: SubscriptionsResponse['subscriptions'];
  submitting: boolean;
  submitError: boolean;
  onSubmit: (draft: SubscribeSubmit) => void;
}

export function SubscribeModal({
  open,
  onOpenChange,
  clientName,
  services,
  existing,
  submitting,
  submitError,
  onSubmit,
}: SubscribeModalProps) {
  const t = useDict(BUSINESS_DICTIONARIES).clients;

  /**
   * Contratables: los que están a la venta, no están completos y el cliente no tiene ya
   * vivos. Contratar dos veces lo mismo no es un alta, es un doble cobro —y el servidor lo
   * rechaza con un 409, así que enseñarlo aquí sería ofrecer una acción que no existe.
   */
  const available = useMemo(() => {
    const taken = new Set(
      existing
        .filter((sub) => sub.status === 'active' || sub.status === 'past_due')
        .map((sub) => sub.serviceId),
    );
    return services.filter((service) => {
      if (!service.active || taken.has(service.id)) return false;
      return service.capacity === null || service.liveSubscriptions < service.capacity;
    });
  }, [services, existing]);

  const [serviceId, setServiceId] = useState('');
  const [price, setPrice] = useState(0);
  const [discountReason, setDiscountReason] = useState('');
  const [method, setMethod] = useState<SubscriptionPaymentMethod>('direct_debit');
  const [automatic, setAutomatic] = useState(true);
  const [firstCharge, setFirstCharge] = useState(todayInputValue);

  const service = available.find((item) => item.id === serviceId) ?? null;
  const currency = service?.currency ?? 'EUR';
  const agreedPriceCents = Math.round(price * 100);
  const listPriceCents = service?.priceCents ?? 0;
  /** Por debajo del catálogo hay que explicar por qué: lo exige el schema, no el capricho. */
  const discounted = service !== null && agreedPriceCents < listPriceCents;

  useEffect(() => {
    if (!open) return;
    const first = available[0] ?? null;
    setServiceId(first?.id ?? '');
    setPrice(first ? first.priceCents / 100 : 0);
    setDiscountReason('');
    setMethod('direct_debit');
    setAutomatic(true);
    setFirstCharge(todayInputValue());
  }, [open, available]);

  /** Elegir servicio siembra el precio de catálogo: lo normal es cobrar lo que pone. */
  const pickService = (id: string) => {
    setServiceId(id);
    const picked = available.find((item) => item.id === id);
    if (picked) setPrice(picked.priceCents / 100);
    setDiscountReason('');
  };

  /** Cambiar a un método manual apaga el automatismo: no hay mandato que ejecutar. */
  const pickMethod = (next: SubscriptionPaymentMethod) => {
    setMethod(next);
    if (!canBeAutomatic(next)) setAutomatic(false);
  };

  const valid =
    service !== null &&
    agreedPriceCents > 0 &&
    firstCharge !== '' &&
    (!discounted || discountReason.trim() !== '');

  const submit = () => {
    if (!valid || submitting || service === null) return;
    onSubmit({
      serviceId: service.id,
      agreedPriceCents,
      discountReason: discounted ? discountReason.trim() : null,
      method,
      automatic,
      // El campo da un día; la API habla en instantes UTC.
      firstChargeAtUtc: `${firstCharge}T09:00:00+00:00`,
    });
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      componentId="CMP-R030-SubscribeModal"
      title={`${t.subscribe_title} ${clientName}`}
      closeLabel={t.form_close}
      width={560}
      footer={
        <>
          <Button
            eventId="business.clients.form.cancel"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {t.form_cancel}
          </Button>
          <Button
            eventId="business.subscriptions.create"
            variant="primary"
            size="sm"
            disabled={!valid}
            loading={submitting}
            onClick={submit}
          >
            {t.subscribe_confirm}
          </Button>
        </>
      }
    >
      {available.length === 0 ? (
        <FormNotice tone="warn">{t.subscribe_no_services}</FormNotice>
      ) : (
        <>
          <Field label={t.subscribe_service}>
            <select
              value={serviceId}
              onChange={(event) => pickService(event.target.value)}
              className={fieldInputClass}
            >
              {available.map((item) => (
                <option key={item.id} value={item.id}>
                  {`${item.name} · ${euros(item.priceCents, item.currency)}`}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label={t.subscribe_price}
              hint={
                service === null
                  ? undefined
                  : `${t.subscribe_list_price} ${euros(listPriceCents, currency)}`
              }
            >
              <input
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(event) => setPrice(Math.max(0, Number(event.target.value)))}
                className={fieldInputClass}
              />
            </Field>

            <Field label={t.subscribe_first_charge}>
              <input
                type="date"
                value={firstCharge}
                onChange={(event) => setFirstCharge(event.target.value)}
                className={fieldInputClass}
              />
            </Field>
          </div>

          {/* Un precio por debajo del catálogo SIN motivo es una fuga de ingresos que nadie
              recuerda haber autorizado. El campo aparece justo cuando hace falta. */}
          {discounted && (
            <Field label={t.subscribe_discount_reason} hint={t.subscribe_discount_hint}>
              <input
                type="text"
                value={discountReason}
                onChange={(event) => setDiscountReason(event.target.value)}
                placeholder={t.subscribe_discount_placeholder}
                className={fieldInputClass}
              />
            </Field>
          )}

          <Field label={t.subscribe_method}>
            <ChoiceGroup
              value={method}
              eventId="business.clients.form.method"
              onChange={pickMethod}
              options={METHODS.map((item) => ({
                value: item,
                label: methodLabel(item, t),
              }))}
            />
          </Field>

          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={automatic}
              disabled={!canBeAutomatic(method)}
              data-event-id="business.clients.form.automatic"
              onChange={(event) => setAutomatic(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[color:var(--color-primary)] disabled:opacity-40"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                {t.subscribe_automatic}
              </span>
              <span className="text-2xs leading-relaxed text-[color:var(--color-text-muted)]">
                {canBeAutomatic(method) ? t.subscribe_automatic_on : t.subscribe_automatic_off}
              </span>
            </span>
          </label>

          {submitError && <FormNotice tone="danger">{t.subscribe_error}</FormNotice>}
        </>
      )}
    </FormModal>
  );
}
