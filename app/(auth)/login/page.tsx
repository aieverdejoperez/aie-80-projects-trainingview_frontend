import { LoginSplit } from '@/components/auth/login-split';

export const metadata = {
  title: 'Iniciar sesión · TrainingView',
  description: 'Accede a tu plan, sesiones y datos en TrainingView.',
};

// PAGE-R002.C001-login-default — réplica fiel del Figma del usuario + skills aplicadas:
// /ui-ux-pro-max + /impeccable + /frontend-design + /brand-guidelines.
// Cubre R002.C001 default · R002.C002 error (state derivado del form) · R002.C003 SSO trio.
// Reemplaza la legacy R01.C01 (decisión 2026-04-25 · CLAUDE.md §10 · refactor R0NN.Cnnn).
export default function LoginPage() {
  return <LoginSplit />;
}
