// TwoFaPage — composición route-level para /login/2fa.
//
// El view es split-screen full-bleed (gestiona su propio layout); aquí NO se
// envuelve en un wrapper centrado (eso lo hacía flotar como tarjeta).

import { TwoFaContainer } from '../components/two-fa-container';

export const metadata = {
  title: 'Verificación en dos pasos · TrainingView',
};

export function TwoFaPage() {
  return <TwoFaContainer />;
}
