// MagicLinkPage — composición route-level para /login/magic-link.
//
// Solo wraps el container en un layout centrado. Sin lógica.

import { MagicLinkContainer } from '../components/magic-link-container';

export const metadata = {
  title: 'Acceso sin contraseña · TrainingView',
};

export function MagicLinkPage() {
  return (
    <div
      data-page-id="PAGE-R01.C03-login-magic-link"
      data-figma-frame="R01.C03"
      className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-12"
    >
      <MagicLinkContainer />
    </div>
  );
}
