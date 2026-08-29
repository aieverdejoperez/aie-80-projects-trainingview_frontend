import { RegisterSsoPage } from '@/features/auth';

export const metadata = {
  title: 'Verificando con tu proveedor · TrainingView',
  description: 'Completa tu registro tras autenticarte con Google, Apple o Microsoft.',
};

// PAGE-R002.C009-register-sso — flow alternativo Step 1 vía SSO.
// Tras callback exchange, usuario completa T&C + intent + opcional cupón/licencia.
// Migrado a branding v2 + view/container split (2026-06-02).
export default function Page() {
  return <RegisterSsoPage />;
}
