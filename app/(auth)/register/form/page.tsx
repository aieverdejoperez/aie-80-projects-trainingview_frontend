import { AuthCard } from '@/components/ui/form-field';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata = {
  title: 'Completar registro · TrainingView',
};

// PAGE-R01.C07-register-form — email + password + role (from previous step) + T&C.
// Includes R01.C09 SSO (top), R01.C12 coupon (optional), R01.C13 license KYC (optional).
export default function RegisterFormPage() {
  return (
    <div data-page-id="PAGE-R01.C07-register-form">
      <AuthCard
        eyebrow="PAGE-R01.C07"
        title="Crea tu cuenta"
        subtitle="Pocos datos para empezar. El resto en el onboarding."
        frameId="R01.C07"
        footer={
          <>
            Mock: <span className="font-mono">exists@*</span> → email ya registrado.
          </>
        }
      >
        <RegisterForm />
      </AuthCard>
    </div>
  );
}
