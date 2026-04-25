import { RegisterStep3 } from '@/components/auth/register-step3';

export const metadata = {
  title: 'Bienvenido · TrainingView',
  description: 'Personaliza tu experiencia en TrainingView.',
};

// PAGE-R002.C008-register-welcome — Step 3 final del flujo de registro nuevo.
// Personalización guiada (3 cards: Atleta / Profesional / Empresa) — RN-A-000:
// solo persiste users.initial_intent; TODOS los usuarios nacen athlete (no role-assignment).
// Skip permitido (ignora intent → user puede personalizar luego desde Settings).
export default function RegisterWelcomePage() {
  return <RegisterStep3 />;
}
