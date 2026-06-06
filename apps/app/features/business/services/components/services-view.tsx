// figma-frame: R031
// services-view.tsx — visual PURO de business/services. Recibe ServicesViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { BillingPeriod, BusinessService } from '../api/contracts/business-services.contract';
import type { ServicesViewProps } from './services-view-props';

const BILLING_LABEL: Record<BillingPeriod, string> = {
  one_time: 'Pago único',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  yearly: 'Anual',
};

/** Formatea céntimos enteros a moneda local es-ES. */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

export function ServicesView({
  services,
  loading,
  error,
  pendingId,
  onCreate,
  onEdit,
  onDelete,
}: ServicesViewProps) {
  return (
    <div
      data-page-id="PAGE-R031-business-services"
      data-figma-frame="R031"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
              Negocio
            </span>
            <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
              R031
            </span>
          </div>
          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            Servicios
          </h2>
          <p className="text-[14px] text-[color:var(--color-text-muted)]">
            Catálogo de servicios que ofreces: precio, periodicidad y disponibilidad.
          </p>
        </div>
        <Button eventId="business.services.create" size="sm" onClick={onCreate}>
          Nuevo servicio
        </Button>
      </header>

      {loading ? (
        <ServicesSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los servicios. Reintenta en unos segundos.
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no tienes servicios en tu catálogo.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {services.map((service) => (
            <li key={service.id}>
              <ServiceCard
                service={service}
                pending={pendingId === service.id}
                onEdit={onEdit}
                onDelete={onDelete}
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
  pending,
  onEdit,
  onDelete,
}: {
  service: BusinessService;
  pending: boolean;
  onEdit: (service: BusinessService) => void;
  onDelete: (service: BusinessService) => void;
}) {
  return (
    <Card>
      <CardBody className="gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[15px] font-semibold text-[color:var(--color-text)]">
                {service.name}
              </span>
              <Pill tone="neutral" variant="outline">
                {BILLING_LABEL[service.billingPeriod]}
              </Pill>
              <Pill tone={service.active ? 'success' : 'neutral'} variant="outline">
                {service.active ? 'Activo' : 'Inactivo'}
              </Pill>
            </div>
            {service.description ? (
              <p className="mt-1 line-clamp-2 text-[12.5px] text-[color:var(--color-text-muted)]">
                {service.description}
              </p>
            ) : null}
          </div>
          <span className="shrink-0 text-[18px] font-semibold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
            {formatMoney(service.priceCents, service.currency)}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border)] pt-3">
          <Button
            eventId="business.services.edit"
            eventProps={{ billingPeriod: service.billingPeriod }}
            variant="ghost"
            size="sm"
            onClick={() => onEdit(service)}
          >
            Editar
          </Button>
          <Button
            eventId="business.services.delete"
            eventProps={{ billingPeriod: service.billingPeriod }}
            variant="danger"
            size="sm"
            loading={pending}
            onClick={() => onDelete(service)}
          >
            Borrar
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function ServicesSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[148px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
