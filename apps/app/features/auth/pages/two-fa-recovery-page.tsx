// TwoFaRecoveryPage — composición route-level para /login/2fa/recovery.
//
// Solo wraps el container en un layout centrado. Sin lógica.

import { TwoFaRecoveryContainer } from '../components/two-fa-recovery-container';

export const metadata = {
  title: 'Código de recuperación · TrainingView',
};

export function TwoFaRecoveryPage() {
  // El view es split-screen full-bleed; sin wrapper centrado (hacía tarjeta).
  return <TwoFaRecoveryContainer />;
}
