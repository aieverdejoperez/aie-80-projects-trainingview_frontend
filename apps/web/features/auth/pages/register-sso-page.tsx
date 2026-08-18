// RegisterSsoPage — composición route-level para /register/sso.
// View v2 incluye su propio shell. Suspense necesario por useSearchParams.

import { Suspense } from 'react';

import { RegisterSsoContainer } from '../components/register-sso-container';

export const metadata = {
  title: 'Verificando con tu proveedor · TrainingView',
  description: 'Completa tu registro tras autenticarte con Google, Apple o Microsoft.',
};

export function RegisterSsoPage() {
  return (
    <Suspense fallback={null}>
      <RegisterSsoContainer />
    </Suspense>
  );
}
