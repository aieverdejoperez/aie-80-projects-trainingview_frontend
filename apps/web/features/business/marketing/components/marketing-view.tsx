'use client';

// figma-frame: /business/marketing
// marketing-view.tsx — visual PURO de business/marketing. Recibe MarketingViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { BUSINESS_DICTIONARIES } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { Card, CardBody, CardHeader, CardTitle } from '@/shared/ui';
import { KpiStrip } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { CampaignChannel } from '../api/contracts/business-marketing.contract';
import type { CampaignStatus } from '../api/contracts/business-marketing.contract';
import type { MarketingCampaign } from '../api/contracts/business-marketing.contract';
import type { MarketingViewProps } from './marketing-view-props';

const CHANNEL_LABEL: Record<CampaignChannel, string> = {
  email: 'Email',
  social: 'Redes',
  referral: 'Referidos',
};

const STATUS_LABEL: Record<CampaignStatus, string> = {
  planned: 'Borrador',
  active: 'Activa',
  paused: 'En pausa',
  finished: 'Completada',
};

const STATUS_TONE: Record<CampaignStatus, 'success' | 'neutral' | 'primary'> = {
  planned: 'neutral',
  active: 'success',
  paused: 'neutral',
  finished: 'primary',
};

/** Formatea enteros con separador de miles es-ES. */
function formatNumber(value: number): string {
  return value.toLocaleString('es-ES');
}

export function MarketingView({
  campaigns,
  referralCode,
  loading,
  error,
  onCreateCampaign,
}: MarketingViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).marketing;
  return (
    <div
      data-page-id="PAGE-R035-business-marketing"
      data-figma-frame="R035"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              Negocio
            </span>
            <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
              R035
            </span>
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
            Marketing
          </h2>
          <p className="text-base text-[color:var(--color-text-muted)]">
            Tus campañas de captación y tu código de referido para crecer.
          </p>
        </div>
        <Button eventId="business.marketing.campaign.create" size="sm" onClick={onCreateCampaign}>
          Nueva campaña
        </Button>
      </header>

      {loading ? (
        <MarketingSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudo cargar el marketing. Reintenta en unos segundos.
        </div>
      ) : (
        <>
          {referralCode ? (
            <Card>
              <CardHeader>
                <CardTitle>{t.referral_code_title}</CardTitle>
              </CardHeader>
              <CardBody>
                <div className="flex items-center justify-between gap-3">
                  <Text size="sm" tone="muted">
                    Compártelo: tus clientes lo usan para unirse y tú sumas referidos.
                  </Text>
                  <span className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-1.5 font-mono text-base font-semibold tracking-wider text-[color:var(--color-text-strong)]">
                    {referralCode}
                  </span>
                </div>
              </CardBody>
            </Card>
          ) : null}

          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
              Aún no tienes campañas. Crea la primera para empezar a captar.
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {campaigns.map((campaign) => (
                <li key={campaign.id}>
                  <CampaignCard campaign={campaign} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function CampaignCard({ campaign }: { campaign: MarketingCampaign }) {
  return (
    <Card>
      <CardBody className="gap-3">
        <div className="flex items-start justify-between gap-2">
          <span className="truncate text-md font-semibold text-[color:var(--color-text)]">
            {campaign.name}
          </span>
          <Pill tone={STATUS_TONE[campaign.status]} variant="outline">
            {STATUS_LABEL[campaign.status]}
          </Pill>
        </div>

        <Pill tone="primary" variant="solid" className="self-start">
          {CHANNEL_LABEL[campaign.channel]}
        </Pill>

        {/* Las dos cifras de la campaña. ERAN dos columnas colgando de un `border-t`: media
            caja: una línea arriba y nada a los lados, así que a igual tamaño de letra pesaban
            distinto que las mismas dos cifras en Inicio o en Informes. Con la banda compartida
            las tres pantallas enseñan un número igual, y aquí además la conversión queda
            pegada al alcance con el mismo filete que separa el resto de la app. */}
        <KpiStrip
          className="mt-1"
          ariaLabel={campaign.name}
          items={[
            {
              key: 'reach',
              label: 'Alcance',
              value: formatNumber(campaign.reach),
            },
            {
              key: 'conversions',
              label: 'Conversiones',
              value: formatNumber(campaign.conversions),
            },
          ]}
        />
      </CardBody>
    </Card>
  );
}

function MarketingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-[112px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[156px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </div>
    </div>
  );
}
