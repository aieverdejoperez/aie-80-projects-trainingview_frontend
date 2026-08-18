// RegisterVerifyPage — composición route-level para /register/verify.
//
// Solo wraps el container. La página completa (split shell + topbar) la arma
// el propio container.

import { RegisterVerifyContainer } from '../components/register-verify-container';

export const metadata = {
  title: 'Verifica tu email · TrainingView',
  description: 'Introduce el código de 6 dígitos que te hemos enviado por email.',
};

export function RegisterVerifyPage() {
  return <RegisterVerifyContainer />;
}
