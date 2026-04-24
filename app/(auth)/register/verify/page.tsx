import { AuthCard } from '@/components/ui/form-field';
import { VerifyEmailForm } from '@/components/auth/verify-email-form';

export const metadata = {
  title: 'Verifica tu email · TrainingView',
};

// PAGE-R01.C08-register-verify-email — 6-digit code + resend cooldown.
export default function RegisterVerifyPage() {
  return (
    <div data-page-id="PAGE-R01.C08-register-verify-email">
      <AuthCard
        eyebrow="PAGE-R01.C08"
        title="Verifica tu email"
        subtitle="Casi listo. Confirma tu dirección."
        frameId="R01.C08"
        footer={
          <>
            Mock: código <span className="font-mono">000000</span> → error · cualquier otro → éxito.
          </>
        }
      >
        <VerifyEmailForm />
      </AuthCard>
    </div>
  );
}
