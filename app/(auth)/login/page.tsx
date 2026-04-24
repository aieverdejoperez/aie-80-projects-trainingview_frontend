import { AuthCard } from '@/components/ui/form-field';
import { LoginForm } from '@/components/auth/login-form';

export const metadata = {
  title: 'Iniciar sesión · TrainingView',
};

// PAGE-R01.C01-login-default — covers R01.C01 default, R01.C02 error state (by form state),
// R01.C04 SSO buttons (integrated above divider).
export default function LoginPage() {
  return (
    <div data-page-id="PAGE-R01.C01-login-default">
      <AuthCard
        eyebrow="PAGE-R01.C01"
        title="Iniciar sesión"
        subtitle="Bienvenido de nuevo a TrainingView"
        frameId="R01.C01"
        footer={
          <>
            Mock auth activo · cualquier email válido + password no vacía entra.
            <br />
            <span className="font-mono">wrong@*</span> → error · <span className="font-mono">blocked@*</span> → bloqueo · <span className="font-mono">2fa@*</span> → 2FA
          </>
        }
      >
        <LoginForm />
      </AuthCard>
    </div>
  );
}
