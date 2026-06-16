'use client';

// ProVerifiedContainer — wiring de R005.C006 (KYC verificado).
//
// Lee el certificado real vía useKycStatusQuery → GET /onboarding/kyc/status
// (kyc.contract): id, fecha de verificación y validez. El nombre/deporte salen
// del draft del coach (details/expertise). CTA "Continuar" → services.

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';

import { useKycStatusQuery } from '../api/queries';
import { ProVerifiedView } from './pro-verified-view';

export function ProVerifiedContainer() {
  const router = useLocalizedRouter();
  const sportLabels = useDict(ONBOARDING_DICTIONARIES).deportes.sport_labels;
  const statusQuery = useKycStatusQuery();
  const details = useProOnboardingStore((s) => s.responses.details);
  const expertise = useProOnboardingStore((s) => s.responses.expertise);

  const coachName = details?.professional_name?.trim() || 'Coach';
  const primarySport = expertise?.primary_sport ? sportLabels[expertise.primary_sport] : null;
  const years = details?.years_experience;
  const subtitleParts = [
    primarySport,
    years != null ? `${years} años de experiencia` : null,
  ].filter(Boolean);
  const coachSubtitle = subtitleParts.join(' · ') || 'Coach verificado';

  return (
    <ProVerifiedView
      coachName={coachName}
      coachSubtitle={coachSubtitle}
      verifiedAt={statusQuery.data?.verified_at ?? null}
      validUntil={statusQuery.data?.valid_until ?? null}
      certificateId={statusQuery.data?.certificate_id ?? null}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onContinue={() => router.push(ROUTES.onboarding.pro.services())}
    />
  );
}
