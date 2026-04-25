import { Suspense } from 'react';
import { RegisterSsoFlow } from '@/components/auth/register-sso';

export const metadata = {
  title: 'Verificando con tu proveedor · TrainingView',
  description: 'Completa tu registro tras autenticarte con Google, Apple o Microsoft.',
};

// PAGE-R002.C009-register-sso — flow alternativo Step 1 (Account creation) vía SSO.
// Reemplaza email+password con autenticación del provider; tras callback exchange,
// usuario completa T&C + intent + opcional cupón/licencia. Skips Step 2 (verify)
// porque provider ya verificó email. Continúa a /register/welcome.
//
// Skills aplicadas: /ui-ux-pro-max + /ui-ux-designer + /frontend-design + /impeccable.
export default function RegisterSsoPage() {
  return (
    <Suspense fallback={null}>
      <RegisterSsoFlow />
    </Suspense>
  );
}
