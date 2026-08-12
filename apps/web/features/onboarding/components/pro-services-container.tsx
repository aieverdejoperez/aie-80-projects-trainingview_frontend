'use client';

// ProServicesContainer — wiring de R005.C007 (Servicios y precios).
//
// Patrón canónico: draft vía useProOnboardingStore, validación con
// ServiciosStepSchema (precios en céntimos) y persistencia vía
// useSaveOnboardingStepMutation → PUT /onboarding/step/servicios. Stripe Connect
// real se gestiona aparte; aquí persistimos la intención + el catálogo de servicios.

import { type CoachService, ServiciosStepSchema } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { ProServicesView } from './pro-services-view';
import type { ProServiceItem } from './pro-services-view-props';

// Servicios de ejemplo precargados (igual que el frame Figma C007). El coach los
// edita/borra y añade los suyos antes de guardar.
const SEED_SERVICES: ProServiceItem[] = [
  {
    name: 'Plan mensual personalizado',
    description: 'por mes · 4 sesiones coach',
    priceCents: 12000,
    active: true,
  },
  {
    name: 'Sesión individual online',
    description: '60 min · videollamada',
    priceCents: 4500,
    active: true,
  },
  {
    name: 'Análisis técnica natación',
    description: 'vídeo + informe detallado',
    priceCents: 8000,
    active: true,
  },
];

function toContract(item: ProServiceItem): CoachService {
  return {
    name: item.name,
    description: item.description,
    price_cents: item.priceCents,
    active: item.active,
  };
}

export function ProServicesContainer() {
  const router = useLocalizedRouter();
  const draft = useProOnboardingStore((s) => s.responses.services);
  const saveStep = useProOnboardingStore((s) => s.saveStep);
  const patchStep = useProOnboardingStore((s) => s.patchStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const initial: ProServiceItem[] =
    draft?.services?.map((s) => ({
      name: s.name,
      description: s.description ?? null,
      priceCents: s.price_cents,
      active: s.active ?? true,
    })) ?? SEED_SERVICES;

  const [stripeConnected] = useState(draft?.stripe_connected ?? true);
  const [services, setServices] = useState<ProServiceItem[]>(initial);
  const [draftName, setDraftName] = useState('');
  const [draftPrice, setDraftPrice] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function persist(next: ProServiceItem[]) {
    patchStep('services', {
      stripe_connected: stripeConnected,
      services: next.map(toContract),
    });
  }

  function addService() {
    const name = draftName.trim();
    if (!name) return;
    const priceEuros = Number.parseFloat(draftPrice.replace(',', '.'));
    const priceCents = Number.isFinite(priceEuros) ? Math.round(priceEuros * 100) : 0;
    const next = [...services, { name, description: null, priceCents, active: true }];
    setServices(next);
    setDraftName('');
    setDraftPrice('');
    persist(next);
  }

  function removeService(index: number) {
    const next = services.filter((_, i) => i !== index);
    setServices(next);
    persist(next);
  }

  async function handleNext() {
    if (saveMutation.isPending) return;
    const parsed = ServiciosStepSchema.safeParse({
      stripe_connected: stripeConnected,
      services: services.map(toContract),
    });
    if (!parsed.success) {
      setErrorMessage('Revisa tus servicios: el precio debe ser un importe válido.');
      return;
    }
    setErrorMessage(null);
    try {
      await saveMutation.mutateAsync({ step: 'servicios', data: parsed.data });
      saveStep('services', parsed.data);
      router.push(ROUTES.onboarding.pro.sessionTour());
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido guardar tus servicios. Inténtalo de nuevo.',
      );
    }
  }

  return (
    <ProServicesView
      stripeConnected={stripeConnected}
      services={services}
      draftName={draftName}
      draftPrice={draftPrice}
      saving={saveMutation.isPending}
      errorMessage={errorMessage ?? undefined}
      onDraftNameChange={setDraftName}
      onDraftPriceChange={setDraftPrice}
      onAddService={addService}
      onRemoveService={removeService}
      onBack={() => router.push(ROUTES.onboarding.pro.verified())}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onNext={handleNext}
    />
  );
}
