// SsoCallbackPage — composición route-level para /login/sso.
// El container arma el split shell + state machine.

import { SsoCallbackContainer } from '../components/sso-callback-container';

export const metadata = {
  title: 'Iniciando sesión · TrainingView',
  description: 'Verificando tu cuenta con Google, Apple o Microsoft.',
};

export function SsoCallbackPage() {
  return <SsoCallbackContainer />;
}
