'use client';

// figma-frame: /business/services
// services-view.tsx — visual PURO de business/services. Recibe ServicesViewProps;
// NO importa api/ (B8, solo type-only del contrato).
//
// Qué estaba mal:
//
// · "BORRAR" ERA EL BOTÓN MÁS LLAMATIVO DE LA PANTALLA. Un rojo relleno en cada tarjeta,
//   con más peso visual que el precio del servicio. La acción irreversible no puede ser la
//   que primero se ve ni la más fácil de pulsar por error: se va al menú "…" de la
//   tarjeta, junto a Editar.
// · Chapas de periodicidad y estado teñidas enteras; ahora son neutras con un punto.
// · No se sabía de un vistazo cuánto del catálogo está a la venta ni cuánto es recurrente,
//   que es lo que decide si el negocio tiene ingresos previsibles o va a golpes.
//
// El precio manda en la tarjeta: es el dato por el que se compara un catálogo.
//
// AÑADIDO CON EL ALTA DE SERVICIOS: la tarjeta enseña ahora CUÁNTA GENTE hay dentro (y las
// plazas, si el servicio tiene cupo). Sin ese dato el catálogo era una lista de precios
// —bonita e inútil para decidir—: no se veía qué se vende de verdad, ni que «Eliminar» iba
// a rebotar porque hay once personas pagando. Y el menú ofrece ARCHIVAR además de borrar,
// que es lo que el coach quiere el 90 % de las veces que pulsa «Borrar».

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Archive, MoreHorizontal, Pencil, Plus, Trash2, Undo2, Users } from 'lucide-react';
import { useState } from 'react';
import type { BillingPeriod, BusinessService } from '../api/contracts/business-services.contract';
import type { ServicesViewProps } from './services-view-props';

type ServicesDict = BusinessDict['services'];

/** Un servicio recurrente es ingreso previsible; un pago único, no. */
const RECURRING: BillingPeriod[] = ['monthly', 'quarterly', 'yearly'];

function periodLabel(period: BillingPeriod, t: ServicesDict): string {
  if (period === 'monthly') return t.billing_monthly;
  if (period === 'quarterly') return t.billing_quarterly;
  if (period === 'yearly') return t.billing_yearly;
  return t.billing_one_off;
}

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

export function ServicesView({
  services,
  loading,
  error,
  pendingId,
  deleteBlock,
  onCreate,
  onEdit,
  onDelete,
  onToggleActive,
  onDismissDeleteBlock,
}: ServicesViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).services;
  const activeCount = services.filter((s) => s.active).length;
  const recurringCount = services.filter((s) => RECURRING.includes(s.billingPeriod)).length;
  const blockedService =
    deleteBlock === null ? null : (services.find((s) => s.id === deleteBlock.serviceId) ?? null);

  return (
    <div
      data-page-id="PAGE-R031-business-services"
      data-figma-frame="R031"
      className="flex flex-col gap-5"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <p className="text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-4">
          {services.length > 0 && (
            <span className="hidden items-center gap-4 text-xs text-[color:var(--color-text-muted)] sm:flex">
              <span>
                <strong className="font-extrabold text-[color:var(--color-text-strong)]">
                  {services.length}
                </strong>{' '}
                {t.summary_catalog}
              </span>
              <span>
                <strong className="font-extrabold text-[color:var(--color-text-strong)]">
                  {activeCount}
                </strong>{' '}
                {t.summary_active}
              </span>
              <span>
                <strong className="font-extrabold text-[color:var(--color-text-strong)]">
                  {recurringCount}
                </strong>{' '}
                {t.summary_recurring}
              </span>
            </span>
          )}
          <button
            type="button"
            data-event-id="business.services.create"
            onClick={onCreate}
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            <Plus size={17} strokeWidth={2.2} />
            {t.new_service}
          </button>
        </div>
      </header>

      {/* Borrado rechazado. No es un error técnico: es el sistema explicando que lo que ha
          movido dinero no se borra, y ofreciendo lo que sí se puede hacer. */}
      {deleteBlock !== null && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-4 py-3"
        >
          <span className="text-xs leading-relaxed text-[color:var(--color-text-strong)]">
            {`${t.delete_blocked_title} ${deleteBlock.totalSubscriptions} ${t.delete_blocked_body}`}
          </span>
          <span className="ml-auto flex items-center gap-2">
            {blockedService?.active && (
              <button
                type="button"
                data-event-id="business.services.archive"
                onClick={() => onToggleActive(blockedService)}
                className="rounded-full bg-[color:var(--color-primary)] px-3.5 py-1.5 text-2xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
              >
                {t.archive}
              </button>
            )}
            <button
              type="button"
              data-event-id="business.services.delete_blocked.dismiss"
              onClick={onDismissDeleteBlock}
              className="rounded-full border border-[color:var(--color-border)] px-3.5 py-1.5 text-2xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              {t.delete_blocked_dismiss}
            </button>
          </span>
        </div>
      )}

      {loading ? (
        <ServicesSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : services.length === 0 ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {services.map((service) => (
            <li key={service.id}>
              <ServiceCard
                service={service}
                t={t}
                busy={pendingId === service.id}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleActive={onToggleActive}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ServiceCard({
  service,
  t,
  busy,
  onEdit,
  onDelete,
  onToggleActive,
}: {
  service: BusinessService;
  t: ServicesDict;
  busy: boolean;
  onEdit: (service: BusinessService) => void;
  onDelete: (service: BusinessService) => void;
  onToggleActive: (service: BusinessService) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  /** Un servicio que nunca se ha contratado es lo único que se puede borrar de verdad. */
  const deletable = service.liveSubscriptions === 0;
  const full = service.capacity !== null && service.liveSubscriptions >= service.capacity;

  return (
    <article
      className={cn(
        'flex h-full flex-col gap-2.5 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 transition-opacity',
        // Un servicio inactivo no está a la venta: se atenúa en vez de esconderse.
        !service.active && 'opacity-70',
        busy && 'pointer-events-none opacity-50',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 className="truncate text-[15px] font-extrabold leading-tight text-[color:var(--color-text-strong)]">
            {service.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip>{periodLabel(service.billingPeriod, t)}</Chip>
            <Chip dot={service.active ? 'var(--color-success)' : 'var(--color-label)'}>
              {service.active ? t.status_active : t.status_inactive}
            </Chip>
          </div>
        </div>

        <div className="flex shrink-0 items-start gap-2">
          <span className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none text-[color:var(--color-text-strong)]">
            {formatMoney(service.priceCents, service.currency)}
          </span>
          {/* Acciones al menú: borrar es irreversible y no puede ser lo más pulsable. */}
          <div className="relative">
            <button
              type="button"
              data-event-id="business.services.menu"
              aria-label={t.actions_label}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="flex size-7 items-center justify-center rounded-[8px] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-inset)] hover:text-[color:var(--color-text-strong)]"
            >
              <MoreHorizontal size={17} strokeWidth={2} />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-8 z-10 flex w-[168px] flex-col rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
              >
                <MenuItem
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(service);
                  }}
                >
                  <Pencil size={16} strokeWidth={1.9} />
                  {t.edit}
                </MenuItem>
                {/* ARCHIVAR va antes que borrar y sin tono de peligro: es reversible y es
                    lo que de verdad quiere hacer quien deja de vender algo. */}
                <MenuItem
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleActive(service);
                  }}
                >
                  {service.active ? (
                    <Archive size={16} strokeWidth={1.9} />
                  ) : (
                    <Undo2 size={16} strokeWidth={1.9} />
                  )}
                  {service.active ? t.archive : t.publish}
                </MenuItem>
                {/* Borrar sólo se ofrece cuando no hay nadie dentro. Enseñarlo igualmente
                    para que el servidor lo rechace después sería prometer una acción que no
                    existe. */}
                {deletable && (
                  <MenuItem
                    danger
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(service);
                    }}
                  >
                    <Trash2 size={16} strokeWidth={1.9} />
                    {t.delete}
                  </MenuItem>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[color:var(--color-text-muted)]">
        {service.description}
      </p>

      {/* CUÁNTA GENTE hay dentro. `mt-auto` lo ancla al pie para que las tarjetas de una
          fila terminen a la misma altura aunque sus descripciones midan distinto. */}
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[color:var(--color-border-soft)] pt-2 text-2xs">
        <span className="flex items-center gap-1.5 text-[color:var(--color-text-muted)]">
          <Users size={12} className="text-[color:var(--color-label)]" aria-hidden />
          <strong className="font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
            {service.liveSubscriptions}
          </strong>
          {service.capacity === null
            ? t.subscribers
            : `${t.subscribers_of} ${service.capacity} ${t.places}`}
        </span>
        {/* «Completo» es un estado del negocio, no una alarma: ámbar, con palabra al lado. */}
        {full && (
          <span className="font-bold" style={{ color: 'var(--color-warn)' }}>
            {t.full}
          </span>
        )}
      </div>
    </article>
  );
}

/** Chapa neutra: borde fino, texto onyx y, como mucho, un punto de estado. */
function Chip({ children, dot }: { children: React.ReactNode; dot?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
      {dot && <span aria-hidden className="size-1.5 rounded-full" style={{ background: dot }} />}
      {children}
    </span>
  );
}

function MenuItem({
  children,
  danger,
  onClick,
}: {
  children: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      data-event-id="business.services.menu"
      onClick={onClick}
      className={cn(
        'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-xs font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]',
        danger ? 'text-[color:var(--color-danger)]' : 'text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </button>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ServicesSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[124px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </ul>
  );
}
