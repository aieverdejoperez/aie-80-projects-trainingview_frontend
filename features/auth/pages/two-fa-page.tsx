// TwoFaPage — composición route-level para /login/2fa.
//
// Solo wraps el container en un layout centrado. Sin lógica.

import { TwoFaContainer } from '../components/two-fa-container';

export const metadata = {
  title: 'Verificación en dos pasos · TrainingView',
};

export function TwoFaPage() {
  return (
    <div
      data-page-id="PAGE-R01.C04-login-2fa"
      data-figma-frame="R01.C04"
      className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-12"
    >
      <TwoFaContainer />
    </div>
  );
}
