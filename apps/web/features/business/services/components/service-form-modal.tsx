'use client';

// service-form-modal.tsx — alta y edición de un servicio del catálogo. R031.
//
// «Nuevo servicio» era un botón sin nada detrás: emitía su analítica y ahí se acababa. El
// contrato tenía POST y PATCH desde el principio; lo que faltaba era el sitio donde decidir
// las cinco cosas que definen un servicio: QUÉ es, CUÁNTO cuesta, CADA CUÁNTO se cobra, si
// tiene PLAZAS y si está a la VENTA.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO ES DECORACIÓN
// ─────────────────────────────────────────────────────────────────────────────
//
// · EL EQUIVALENTE MENSUAL, mientras escribes. Un plan trimestral de 240 € no son 240 € de
//   ingreso recurrente: son 80 €/mes. Es la misma normalización con la que se calcula el
//   MRR del Resumen (`subscription-billing.ts`), y ponerla aquí evita el error clásico de
//   fijar precios comparando un trimestral con un mensual como si fueran la misma cifra.
//
// · EL CAMBIO DE PRECIO CON GENTE DENTRO es una PREGUNTA, no un guardado silencioso. Si el
//   servicio tiene suscripciones vivas y tocas el precio, el formulario para y hace elegir:
//   o rige sólo para quien entre a partir de ahora (por defecto), o se le repercute también
//   a quien ya paga —que es cobrarle más de lo que pactó y por eso nunca puede ser el
//   comportamiento automático. El porqué completo está en la cabecera del contrato.
//
// · EL CUPO se declara aquí porque un coach vende sus horas, no licencias. El formulario
//   además no deja poner menos plazas que suscripciones vivas: reducir el cupo a 3 cuando
//   hay 8 personas dentro no expulsa a nadie, sólo deja el catálogo mintiendo.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/shared/ui';
import { useEffect, useState } from 'react';
import { ChoiceGroup, Field, FormModal, FormNotice, fieldInputClass } from '../../ui/form-modal';
import type { BillingPeriod, BusinessService } from '../api/contracts/business-services.contract';
import type { ServiceFormSubmit } from './services-view-props';

type ServicesDict = BusinessDict['services'];

const PERIODS: BillingPeriod[] = ['monthly', 'quarterly', 'yearly', 'one_time'];

/** Meses de cada periodo, para el equivalente mensual. `one_time` no es recurrente. */
const MONTHS_PER_PERIOD: Record<BillingPeriod, number | null> = {
  one_time: null,
  monthly: 1,
  quarterly: 3,
  yearly: 12,
};

/**
 * Moneda del catálogo. El gestor de negocio es de un autónomo español y todas sus pantallas
 * formatean en es-ES/EUR; ofrecer un selector de divisa aquí prometería una multi-moneda que
 * ni el Resumen ni Facturación saben mostrar. Cuando exista, este es el único sitio a tocar.
 */
const DEFAULT_CURRENCY = 'EUR';

function periodLabel(period: BillingPeriod, t: ServicesDict): string {
  if (period === 'monthly') return t.billing_monthly;
  if (period === 'quarterly') return t.billing_quarterly;
  if (period === 'yearly') return t.billing_yearly;
  return t.billing_one_off;
}

function euros(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

export interface ServiceFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Servicio a editar, o `null` para un alta. */
  service: BusinessService | null;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (draft: ServiceFormSubmit) => void;
}

export function ServiceFormModal({
  open,
  onOpenChange,
  service,
  submitting,
  submitError,
  onSubmit,
}: ServiceFormModalProps) {
  const t = useDict(BUSINESS_DICTIONARIES).services;
  const editing = service !== null;
  const liveSubscriptions = service?.liveSubscriptions ?? 0;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  // El precio se teclea en EUROS y se guarda en CÉNTIMOS enteros. La conversión ocurre en
  // un único punto (`priceCents`) para que no haya dos redondeos distintos en el archivo.
  const [price, setPrice] = useState(0);
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');
  const [limited, setLimited] = useState(false);
  const [capacity, setCapacity] = useState(10);
  const [active, setActive] = useState(true);
  const [applyPriceToExisting, setApplyPriceToExisting] = useState(false);

  // Al abrir se siembra con el servicio en edición (o en blanco para un alta). Sin esto, el
  // segundo servicio que crearas arrastraría los datos del primero y se publicaría un
  // duplicado sin que se notara.
  useEffect(() => {
    if (!open) return;
    setName(service?.name ?? '');
    setDescription(service?.description ?? '');
    setPrice(service ? service.priceCents / 100 : 0);
    setBillingPeriod(service?.billingPeriod ?? 'monthly');
    setLimited(service?.capacity !== null && service?.capacity !== undefined);
    setCapacity(service?.capacity ?? 10);
    setActive(service?.active ?? true);
    // La repercusión del precio NUNCA se recuerda entre aperturas: es una decisión puntual
    // sobre un cambio concreto, no una preferencia del coach.
    setApplyPriceToExisting(false);
  }, [open, service]);

  const currency = service?.currency ?? DEFAULT_CURRENCY;
  const priceCents = Math.round(price * 100);
  const months = MONTHS_PER_PERIOD[billingPeriod];
  const monthlyCents = months === null ? null : Math.round(priceCents / months);

  const priceChanged = editing && priceCents !== service.priceCents;
  /** El precio sólo es una decisión difícil cuando hay alguien pagándolo. */
  const priceAffectsPeople = priceChanged && liveSubscriptions > 0;
  /** Bajar el cupo por debajo de la gente que ya está dentro deja el catálogo mintiendo. */
  const capacityTooLow = limited && capacity < liveSubscriptions;

  const valid = name.trim() !== '' && priceCents > 0 && !capacityTooLow;

  const submit = () => {
    if (!valid || submitting) return;
    onSubmit({
      id: service?.id ?? null,
      name: name.trim(),
      description: description.trim(),
      priceCents,
      currency,
      billingPeriod,
      active,
      capacity: limited ? capacity : null,
      // Sólo se manda cuando de verdad hay un cambio de precio que repercutir.
      applyPriceToExisting: priceAffectsPeople ? applyPriceToExisting : false,
    });
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      componentId="CMP-R031-ServiceFormModal"
      title={editing ? t.form_title_edit : t.form_title_new}
      closeLabel={t.form_close}
      footer={
        <>
          <span className="mr-auto text-2xs text-[color:var(--color-text-muted)]">
            {active ? t.form_hint_published : t.form_hint_draft}
          </span>
          <Button
            eventId="business.services.form.cancel"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {t.form_cancel}
          </Button>
          <Button
            eventId={editing ? 'business.services.edit' : 'business.services.create'}
            variant="primary"
            size="sm"
            disabled={!valid}
            loading={submitting}
            onClick={submit}
          >
            {editing ? t.form_save : t.form_create}
          </Button>
        </>
      }
    >
      <Field label={t.form_name}>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.form_name_placeholder}
          className={fieldInputClass}
        />
      </Field>

      <Field label={t.form_description} hint={t.form_description_hint}>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          className={cn(fieldInputClass, 'resize-none')}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label={t.form_price}
          hint={
            // El equivalente mensual sólo tiene sentido en lo recurrente: un pago único no
            // aporta MRR y anunciar «12,50 €/mes» de una sesión suelta sería falso.
            monthlyCents !== null && months !== 1 && priceCents > 0
              ? `${euros(monthlyCents, currency)} ${t.form_price_monthly_equiv}`
              : undefined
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

        <Field label={t.form_currency}>
          <input
            type="text"
            value={currency}
            readOnly
            className={cn(fieldInputClass, 'opacity-60')}
          />
        </Field>
      </div>

      <Field label={t.form_period}>
        <ChoiceGroup
          value={billingPeriod}
          eventId="business.services.form.period"
          onChange={setBillingPeriod}
          options={PERIODS.map((period) => ({
            value: period,
            label: periodLabel(period, t),
          }))}
        />
      </Field>

      {/* CUPO — un servicio de seguimiento diario no admite cincuenta personas. */}
      <Field label={t.form_capacity} hint={limited ? undefined : t.form_capacity_hint}>
        <div className="flex flex-wrap items-center gap-3">
          <Toggle
            checked={limited}
            eventId="business.services.form.capacity"
            label={t.form_capacity_limited}
            onChange={setLimited}
          />
          {limited && (
            <input
              type="number"
              min={1}
              value={capacity}
              aria-label={t.form_capacity_places}
              onChange={(event) => setCapacity(Math.max(1, Number(event.target.value)))}
              className={cn(fieldInputClass, 'w-[110px]')}
            />
          )}
          {limited && liveSubscriptions > 0 && (
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {`${liveSubscriptions} ${t.form_capacity_taken}`}
            </span>
          )}
        </div>
      </Field>

      {capacityTooLow && (
        <FormNotice tone="danger">{`${t.form_capacity_error} ${liveSubscriptions}.`}</FormNotice>
      )}

      {/* PUBLICADO — archivar es esto, no borrar. */}
      <Field label={t.form_published}>
        <Toggle
          checked={active}
          eventId="business.services.form.published"
          label={active ? t.form_published_on : t.form_published_off}
          onChange={setActive}
        />
      </Field>

      {/* La decisión que separa cambiar una etiqueta de cobrarle más a once personas. */}
      {priceAffectsPeople && (
        <div className="flex flex-col gap-2 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] p-3">
          <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
            {t.form_price_change_title}
          </span>
          <p className="text-xs leading-relaxed text-[color:var(--color-text-muted)]">
            {`${liveSubscriptions} ${t.form_price_change_body} ${euros(service.priceCents, currency)}.`}
          </p>
          <ChoiceGroup
            value={applyPriceToExisting ? 'all' : 'new'}
            eventId="business.services.form.price_policy"
            onChange={(value) => setApplyPriceToExisting(value === 'all')}
            options={[
              { value: 'new', label: t.form_price_only_new },
              { value: 'all', label: t.form_price_also_existing },
            ]}
          />
          {applyPriceToExisting && (
            <FormNotice tone="warn">
              {`${t.form_price_warning} ${euros(priceCents, currency)}.`}
            </FormNotice>
          )}
        </div>
      )}

      {submitError && <FormNotice tone="danger">{t.form_error}</FormNotice>}
    </FormModal>
  );
}

/**
 * Interruptor de sí/no. Es un `checkbox` de verdad (no un div con `onClick`) para que el
 * teclado y el lector de pantalla lo encuentren solos; lo único que se pinta a mano es la
 * pastilla.
 */
function Toggle({
  checked,
  label,
  eventId,
  onChange,
}: {
  checked: boolean;
  label: string;
  eventId: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2">
      <input
        type="checkbox"
        checked={checked}
        data-event-id={eventId}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'relative h-5 w-9 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[color:var(--color-primary)]',
          checked ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-border)]',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-4 rounded-full bg-[color:var(--color-surface)] transition-[left]',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </span>
      <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{label}</span>
    </label>
  );
}
