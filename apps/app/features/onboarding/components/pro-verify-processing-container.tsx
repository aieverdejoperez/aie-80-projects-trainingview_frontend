'use client';

// ProVerifyProcessingContainer — wiring de R005.C005 (KYC en proceso).
//
// Lee el estado real del proceso vía useKycStatusQuery → GET /onboarding/kyc/status
// (kyc.contract) para situar el timeline y mostrar las horas estimadas. La CTA
// "Continuar configurando" lleva a la pantalla de resultado (verified) — en el
// mock el status devuelve 'verified', de modo que el flujo es recorrible.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';

import { useKycStatusQuery } from '../api/queries';
import { ProVerifyProcessingView } from './pro-verify-processing-view';

export function ProVerifyProcessingContainer() {
  const router = useLocalizedRouter();
  const statusQuery = useKycStatusQuery();

  const status = statusQuery.data?.status;
  // El timeline tiene 4 pasos: recibido(0) · análisis(1) · manual(2) · resultado(3).
  // processing → análisis en curso (1); verified/rejected → resultado (3).
  const activeTimelineStep = status === 'verified' || status === 'rejected' ? 3 : 1;
  const estimatedHours = statusQuery.data?.estimated_hours ?? 48;

  return (
    <ProVerifyProcessingView
      activeTimelineStep={activeTimelineStep}
      estimatedHours={estimatedHours}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onContinue={() => router.push(ROUTES.onboarding.pro.verified())}
    />
  );
}
