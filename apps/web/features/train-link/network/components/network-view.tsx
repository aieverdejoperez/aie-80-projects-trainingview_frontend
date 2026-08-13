'use client';

// figma-frame: /train-link/network
// network-view.tsx — visual PURO de train-link/network (descubrir coaches). Recibe
// NetworkViewProps; NO importa api/ (B8). v0 estructura-antes-de-mockup: el diseño
// (Laurent) refina contra el contrato.

import { TRAIN_LINK_DICTIONARIES } from '@/lib/i18n/dictionaries/train-link';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, CardBody, Icon, Pill, Text } from '@/shared/ui';
import type { CoachCard } from '../api/contracts/network.contract';
import type { NetworkViewProps } from './network-view-props';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

export function NetworkView({ coaches, loading, error, pendingId, onContact }: NetworkViewProps) {
  const t = useDict(TRAIN_LINK_DICTIONARIES);
  return (
    <div data-page-id="PAGE-R036-network" data-figma-frame="R036" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            {t.brand}
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R036
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong">
          {t.network.title}
        </Text>
        <Text size="sm" tone="muted">
          {t.network.subtitle}
        </Text>
      </header>

      {loading ? (
        <NetworkSkeleton />
      ) : error ? (
        <EmptyBox>{t.network.error}</EmptyBox>
      ) : coaches.length === 0 ? (
        <EmptyBox>{t.network.empty}</EmptyBox>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {coaches.map((coach) => (
            <li key={coach.id}>
              <CoachCardItem
                coach={coach}
                pending={pendingId === coach.id}
                onContact={() => onContact(coach)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CoachCardItem({
  coach,
  pending,
  onContact,
}: {
  coach: CoachCard;
  pending: boolean;
  onContact: () => void;
}) {
  const t = useDict(TRAIN_LINK_DICTIONARIES);
  return (
    <Card>
      <CardBody className="flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
            <Icon name="network" size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Text as="span" weight="semibold" truncate className="text-base">
                {coach.name}
              </Text>
              {coach.verified ? (
                <Pill tone="success" variant="outline">
                  {t.network.verified}
                </Pill>
              ) : null}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[color:var(--color-text-muted)]">
              <Icon name="star" size={13} className="text-[color:var(--color-text-strong)]" />
              <span>
                {coach.rating.toFixed(1)} · {coach.reviewCount}{' '}
                {coach.reviewCount === 1 ? t.network.review_singular : t.network.review_plural}
              </span>
            </div>
          </div>
          <Text as="span" weight="semibold" tone="strong" className="shrink-0 text-base">
            {formatMoney(coach.hourlyRateCents, coach.currency)}
            <span className="font-normal text-[color:var(--color-text-muted)]">
              {t.network.per_hour}
            </span>
          </Text>
        </div>

        {coach.sports.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {coach.sports.map((sport) => (
              <Pill key={sport} tone="neutral" variant="outline">
                {sport}
              </Pill>
            ))}
          </div>
        ) : null}

        {coach.bio ? (
          <Text size="sm" tone="muted" className="line-clamp-2">
            {coach.bio}
          </Text>
        ) : null}

        <div className="flex justify-end">
          <Button
            eventId="trainlink.network.contact"
            eventProps={{ coachId: coach.id }}
            size="sm"
            loading={pending}
            onClick={onContact}
          >
            {t.network.contact}
          </Button>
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

function NetworkSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[148px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
