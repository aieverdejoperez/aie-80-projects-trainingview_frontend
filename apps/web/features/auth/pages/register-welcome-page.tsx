// RegisterWelcomePage — composición route-level para /register/welcome (step 3).
// View v2 incluye su propio shell (split-hero responsive).

import { RegisterWelcomeContainer } from '../components/register-welcome-container';

export const metadata = {
  title: 'Bienvenido · TrainingView',
  description: 'Personaliza tu experiencia en TrainingView.',
};

export function RegisterWelcomePage() {
  return <RegisterWelcomeContainer />;
}
