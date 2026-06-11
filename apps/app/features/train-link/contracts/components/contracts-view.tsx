'use client';

// figma-frame: /train-link/contracts
// contracts-view.tsx — visual PURO de train-link/contracts (acuerdos coach↔atleta).
// Display-only. Recibe ContractsViewProps; NO importa api/ (B8). v0
// estructura-antes-de-mockup.

import { Card, CardBody, Icon, Pill, Text } from '@/shared/ui';
import type { CoachingContract, CoachingContractStatus } from '../api/contracts/contracts.contract';
import type { ContractsViewProps } from './contracts-view-props';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

function formatDate(isoUtc: string): string {
  return new Date(isoUtc).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const STATUS_LABEL: Record<CoachingContractStatus, string> = {
  active: 'Activo',
  paused: 'En pausa',
  ended: 'Finalizado',
};

const STATUS_TONE: Record<CoachingContractStatus, 'primary' | 'neutral' | 'success' | 'danger'> = {
  active: 'success',
  paused: 'neutral',
  ended: 'neutral',
};

export function ContractsView({ contracts, loading, error }: ContractsViewProps) {
  return (
    <div data-page-id="PAGE-R038-contracts" data-figma-frame="R038" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Train-Link
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R038
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong">
          Contratos
        </Text>
        <Text size="sm" tone="muted">
          Tus acuerdos de coaching activos, en pausa y finalizados.
        </Text>
      </header>

      {loading ? (
        <ContractsSkeleton />
      ) : error ? (
        <EmptyBox>No se pudieron cargar los contratos. Reintenta en unos segundos.</EmptyBox>
      ) : contracts.length === 0 ? (
        <EmptyBox>Aún no tienes contratos de coaching.</EmptyBox>
      ) : (
        <ul className="flex flex-col gap-3">
          {contracts.map((contract) => (
            <li key={contract.id}>
              <ContractItem contract={contract} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ContractItem({ contract }: { contract: CoachingContract }) {
  return (
    <Card>
      <CardBody className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name="contract" size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Text as="span" weight="semibold" truncate className="text-base">
              {formatMoney(contract.monthlyCents, contract.currency)}
              <span className="font-normal text-[color:var(--color-text-muted)]">/mes</span>
            </Text>
            <Pill tone={STATUS_TONE[contract.status]} variant="outline">
              {STATUS_LABEL[contract.status]}
            </Pill>
          </div>
          <Text size="sm" tone="muted" className="mt-0.5">
            Desde {formatDate(contract.startAtUtc)}
            {contract.endAtUtc ? ` · hasta ${formatDate(contract.endAtUtc)}` : ''}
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

function ContractsSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
