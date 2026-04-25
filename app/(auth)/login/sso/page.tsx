import { Suspense } from 'react';
import { LoginSsoFlow } from '@/components/auth/login-sso';

export const metadata = {
  title: 'Iniciando sesión · TrainingView',
  description: 'Verificando tu cuenta con Google, Apple o Microsoft.',
};

// PAGE-R002.C010-login-sso — flujo SSO de inicio de sesión. Tras click en SSO en /login,
// MSW redirect aquí con ?provider=&code=&state=. Componente LoginSsoFlow ejecuta callback
// exchange y resuelve a uno de 4 paths: logged_in (→ /inicio), requires_2fa (→ /login/2fa),
// no_account (CTA crear cuenta → /register/sso), error (CTA volver a /login).
//
// Skills aplicadas: /ui-ux-pro-max + /ui-ux-designer + /ux-design + /frontend-design + /impeccable.
export default function LoginSsoPage() {
  return (
    <Suspense fallback={null}>
      <LoginSsoFlow />
    </Suspense>
  );
}
