// MagicLinkPage — composición route-level para /login/magic-link.
//
// Solo wraps el container en un layout centrado. Sin lógica.

import { MagicLinkContainer } from '../components/magic-link-container';

export const metadata = {
  title: 'Acceso sin contraseña · TrainingView',
};

export function MagicLinkPage() {
  // El view es split-screen full-bleed; sin wrapper centrado (hacía tarjeta).
  return <MagicLinkContainer />;
}
