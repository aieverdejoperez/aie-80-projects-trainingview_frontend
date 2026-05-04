import { AuthCard } from '@/components/ui/form-field';
import { RecoveryRequestForm } from '@/components/auth/recovery-request-form';

export const metadata = {
  title: 'Recuperar contraseña · TrainingView',
};

// PAGE-R01.C16-recovery-request — anti-enum request.
export default function RecoveryPage() {
  return (
    <div data-page-id="PAGE-R01.C16-recovery-request">
      <AuthCard
        eyebrow="PAGE-R01.C16"
        title="Recupera tu contraseña"
        subtitle="Te enviaremos una contraseña temporal por email."
        frameId="R01.C16"
      >
        <RecoveryRequestForm />
      </AuthCard>
    </div>
  );
}
