'use client';

// OrgTipoContainer — wiring de /onboarding/business (R006.C001, rama empresa
// elegida en el Paso 2 del registro). La selección de tipo se mantiene local;
// R006.C002+ (datos de la organización) aún no existen: "Siguiente" aterriza
// en home como placeholder hasta construirlos.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { useState } from 'react';

import { ROUTES } from '@/lib/routes/gen';

import { OrgTipoView } from './org-tipo-view';
import type { OrgTipo } from './org-tipo-view-props';

export function OrgTipoContainer() {
  const router = useLocalizedRouter();
  // Default fiel al frame R006.C001 (TipoOrg-Default muestra "Centro deportivo").
  const [selected, setSelected] = useState<OrgTipo>('centro');
  const [submitting, setSubmitting] = useState(false);

  function handleContinue() {
    setSubmitting(true);
    // TODO(R006.C002): cuando exista el paso "Datos de la organización", navegar
    // ahí pasando `selected` (futuro org-onboarding-store).
    useActiveRoleStore.getState().addProfile('empresa');
    router.push(ROUTES.app.home());
    router.refresh();
  }

  function handleBack() {
    router.back();
  }

  function handleSkip() {
    router.push(`${ROUTES.app.home()}?onboarding_skipped=1`);
    router.refresh();
  }

  return (
    <OrgTipoView
      selected={selected}
      submitting={submitting}
      onSelect={setSelected}
      onBack={handleBack}
      onContinue={handleContinue}
      onSkip={handleSkip}
    />
  );
}
