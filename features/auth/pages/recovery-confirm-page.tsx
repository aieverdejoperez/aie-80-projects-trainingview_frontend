// RecoveryConfirmPage — composición route-level para /recovery/confirm.

import { RecoveryConfirmContainer } from '../components/recovery-confirm-container';

export const metadata = {
  title: 'Establecer nueva contraseña · TrainingView',
};

export function RecoveryConfirmPage() {
  return (
    <div
      data-page-id="PAGE-R01.C17-recovery-confirm"
      data-figma-frame="R01.C17"
      className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-12"
    >
      <RecoveryConfirmContainer />
    </div>
  );
}
