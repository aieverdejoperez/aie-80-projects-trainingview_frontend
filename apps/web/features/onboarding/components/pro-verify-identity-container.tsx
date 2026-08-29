'use client';

// ProVerifyIdentityContainer — wiring de R005.C004 (KYC upload).
//
// La subida de documentos se persiste vía useSubmitKycMutation → POST
// /onboarding/kyc/submit (kyc.contract). KYC es un dominio aparte del onboarding
// `responses` (TODO(Pedro) transport real). El binario real va a storage por
// separado; aquí registramos la referencia (kind + file_name + size) que es lo
// que el contrato/mock espera. Al resolver, navega a verify-processing.

import { type KycDocument, KycSubmitRequestSchema } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useSubmitKycMutation } from '../api/queries';
import { ProVerifyIdentityView } from './pro-verify-identity-view';
import type { KycDocFile } from './pro-verify-identity-view-props';

// Mock de selección de archivo (sin file picker real: el storage es un dominio
// aparte). Genera una referencia plausible para que el contrato KYC tenga forma.
function mockPick(kind: 'identity' | 'activity_proof'): {
  doc: KycDocFile;
  sizeBytes: number;
} {
  const fileName = kind === 'identity' ? 'documento_identidad.pdf' : 'justificante_actividad.pdf';
  const sizeBytes = kind === 'identity' ? 2_411_520 : 1_887_232;
  const sizeLabel = `${(sizeBytes / 1_048_576).toFixed(1)} MB`;
  return { doc: { fileName, sizeLabel }, sizeBytes };
}

export function ProVerifyIdentityContainer() {
  const router = useLocalizedRouter();
  const submitMutation = useSubmitKycMutation();

  const [identityDoc, setIdentityDoc] = useState<KycDocFile | null>(null);
  const [identityBytes, setIdentityBytes] = useState(0);
  const [activityDoc, setActivityDoc] = useState<KycDocFile | null>(null);
  const [activityBytes, setActivityBytes] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function selectIdentity() {
    const { doc, sizeBytes } = mockPick('identity');
    setIdentityDoc(doc);
    setIdentityBytes(sizeBytes);
  }
  function selectActivity() {
    const { doc, sizeBytes } = mockPick('activity_proof');
    setActivityDoc(doc);
    setActivityBytes(sizeBytes);
  }

  const canSubmit = identityDoc != null;

  async function handleSubmit() {
    if (submitMutation.isPending || !identityDoc) return;
    const documents: KycDocument[] = [
      {
        kind: 'identity',
        file_name: identityDoc.fileName,
        size_bytes: identityBytes,
      },
    ];
    if (activityDoc) {
      documents.push({
        kind: 'activity_proof',
        file_name: activityDoc.fileName,
        size_bytes: activityBytes,
      });
    }
    const parsed = KycSubmitRequestSchema.safeParse({ documents });
    if (!parsed.success) {
      setErrorMessage('Sube al menos un documento de identidad para continuar.');
      return;
    }
    setErrorMessage(null);
    try {
      await submitMutation.mutateAsync(parsed.data);
      router.push(ROUTES.onboarding.pro.verifyProcessing());
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido enviar tus documentos. Inténtalo de nuevo.',
      );
    }
  }

  return (
    <ProVerifyIdentityView
      identityDoc={identityDoc}
      activityDoc={activityDoc}
      saving={submitMutation.isPending}
      canSubmit={canSubmit}
      errorMessage={errorMessage ?? undefined}
      onSelectIdentity={selectIdentity}
      onSelectActivity={selectActivity}
      onReplaceIdentity={selectIdentity}
      onBack={() => router.push(ROUTES.onboarding.pro.expertise())}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onSubmit={handleSubmit}
    />
  );
}
