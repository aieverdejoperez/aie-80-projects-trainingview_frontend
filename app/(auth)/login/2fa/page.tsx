import { TwoFaForm } from '@/components/auth/two-fa-form';
import { AuthCard } from '@/components/ui/form-field';
import { Suspense } from 'react';

export const metadata = {
  title: 'Verificación en dos pasos · TrainingView',
};

// PAGE-R01.C04-login-2fa — 2FA input after login step when requires_2fa === true.
export default function TwoFaPage() {
  return (
    <div data-page-id="PAGE-R01.C04-login-2fa">
      <AuthCard
        eyebrow="PAGE-R01.C04"
        title="Verificación en dos pasos"
        subtitle="Introduce el código de tu app de autenticación."
        frameId="R01.C04"
        footer={
          <>
            Código válido: cualquier 6 dígitos distintos de{' '}
            <span className="font-mono">000000</span>.
          </>
        }
      >
        <Suspense>
          <TwoFaForm />
        </Suspense>
      </AuthCard>
    </div>
  );
}
