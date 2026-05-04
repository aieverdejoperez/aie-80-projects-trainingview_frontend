import { Suspense } from 'react';
import { AuthCard } from '@/components/ui/form-field';
import { RecoveryConfirmForm } from '@/components/auth/recovery-confirm-form';

export const metadata = {
  title: 'Nueva contraseña · TrainingView',
};

// PAGE-R01.C17-recovery-confirm — set new password from recovery link.
export default function RecoveryConfirmPage() {
  return (
    <div data-page-id="PAGE-R01.C17-recovery-confirm">
      <AuthCard
        eyebrow="PAGE-R01.C17"
        title="Nueva contraseña"
        subtitle="Introduce la contraseña temporal y define una nueva."
        frameId="R01.C17"
        footer={
          <>
            La clave temporal llega por email. Si falla, solicita una nueva desde la pantalla
            anterior.
          </>
        }
      >
        <Suspense>
          <RecoveryConfirmForm />
        </Suspense>
      </AuthCard>
    </div>
  );
}
