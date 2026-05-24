import { PasswordChangeForm } from '@/components/settings/password-change-form';
import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import type { Metadata } from 'next';

// PAGE-R24.C02-settings-seguridad — cambio contraseña + 2FA + sesiones + security events.
// Compromiso Pedro+Martí Daily 2026-05-05 §2.23 → entregable 2026-05-06.
//
// Spec UIUX Master R24.C02 (vista mínima viable para el daily):
//   1) Cambio contraseña (este commit)
//   2) 2FA enroll/manage  → siguiente sesión (contrato + MSW listos)
//   3) Sesiones activas   → siguiente sesión (contrato + MSW listos)
//   4) Security events    → TV-417/TV-437 (contrato + MSW + fixtures listos)

export const metadata: Metadata = {
  title: 'Seguridad · TrainingView',
  description:
    'Gestiona la contraseña, la verificación en dos pasos y las sesiones activas de tu cuenta.',
};

export default function SettingsSeguridadPage() {
  return (
    <div data-page-id="PAGE-R24.C02-settings-seguridad" data-figma-frame="R24.C02">
      <SettingsSectionHeader
        title="Seguridad"
        description="Tu acceso a TrainingView. Cambia tu contraseña, activa la verificación en dos pasos y revisa tus sesiones."
        frameId="R24.C02"
      />

      <PasswordChangeForm />

      {/*
        TODO post-Daily 2026-05-06:
        - <TwoFactorPanel/>          → twoFaEnrollStart / Verify / Disable / RegenerateRecoveryCodes
        - <ActiveSessionsPanel/>     → listSessions / revokeSession / revokeOtherSessions
        - <SecurityEventsPanel/>     → listSecurityEvents (filtros + export CSV RGPD Art.15)
        Contratos Zod + MSW handlers ya listos en account.contract.ts + account-handlers.ts.
        Cuando Pedro suba el backend real → flip NEXT_PUBLIC_MOCK_API=false, sin más cambios.
      */}
    </div>
  );
}
