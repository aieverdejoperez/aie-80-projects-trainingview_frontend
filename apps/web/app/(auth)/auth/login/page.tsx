import { LoginContainer } from '@/features/auth';

export const metadata = {
  title: 'Iniciar sesión · TrainingView',
  description: 'Accede a tu plan, sesiones y datos en TrainingView.',
};

// PAGE-R002.C001-login-default.
// Consume `LoginContainer` (features/auth) que renderiza `LoginView` con layout
// split-hero 50/50, tokens var(--*) y primitivas de @/shared/ui.
export default function LoginPage() {
  return <LoginContainer />;
}
