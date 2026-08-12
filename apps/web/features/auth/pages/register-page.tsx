// RegisterPage — composición route-level para /register (step 1 wizard).
// El container arma el split shell + form.

import { RegisterContainer } from '../components/register-container';

export const metadata = {
  title: 'Crear cuenta · TrainingView',
  description: 'Únete a TrainingView en menos de 1 minuto. Sin tarjeta.',
};

export function RegisterPage() {
  return <RegisterContainer />;
}
