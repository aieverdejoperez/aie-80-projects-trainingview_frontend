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
        subtitle="Elige una contraseña nueva para tu cuenta."
        frameId="R01.C17"
        footer={
          <>
            Mock: token empezando por <span className="font-mono">expired</span> → caducado · token
            &lt; 10 chars → inválido.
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
