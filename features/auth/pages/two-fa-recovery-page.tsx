// TwoFaRecoveryPage — composición route-level para /login/2fa/recovery.
//
// Solo wraps el container en un layout centrado. Sin lógica.

import { TwoFaRecoveryContainer } from '../components/two-fa-recovery-container';

export const metadata = {
  title: 'Código de recuperación · TrainingView',
};

export function TwoFaRecoveryPage() {
  return (
    <div
      data-page-id="PAGE-R01.C04R-login-2fa-recovery"
      data-figma-frame="R01.C04R"
      className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-12"
    >
      <TwoFaRecoveryContainer />
    </div>
  );
}
