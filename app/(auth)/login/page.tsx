import { LoginContainer } from '@/features/auth';

export const metadata = {
  title: 'Iniciar sesión · TrainingView',
  description: 'Accede a tu plan, sesiones y datos en TrainingView.',
};

// PAGE-R002.C001-login-default · MIGRADO A BRANDING V2 — 2026-05-31.
// Consume `LoginContainer` (features/auth) que renderiza `LoginView` v2 con
// layout split-hero 50/50, tokens var(--brand-v2-*) y primitivas v2
// (BrandBadge, AccentLine, Pill, SocialButton). Reemplaza el legacy
// `<LoginSplit />` de `components/auth/login-split.tsx` (branding v1).
export default function LoginPage() {
  return <LoginContainer />;
}
