import { RegisterWelcomePage } from '@/features/auth';

export const metadata = {
  title: 'Bienvenido · TrainingView',
  description: 'Personaliza tu experiencia en TrainingView.',
};

// PAGE-R002.C008-register-welcome — Step 3 final del flujo de registro.
// Personalización guiada (3 cards: Atleta / Profesional / Empresa) — RN-A-000:
// solo persiste users.initial_intent; TODOS los usuarios nacen athlete.
// Migrado a branding v2 + view/container split (2026-06-02).
export default function Page() {
  return <RegisterWelcomePage />;
}
