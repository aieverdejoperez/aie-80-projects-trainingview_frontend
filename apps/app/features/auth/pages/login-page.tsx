// LoginPage — composición a nivel de ruta. El App Router
// (`app/(auth)/login/page.tsx`) renderiza este componente. La página solo
// se ocupa del layout del shell; toda la lógica vive en LoginContainer,
// que a su vez delega la presentación a LoginView (piloto split TV-531).

import { LoginContainer } from '../components/login-container';

export function LoginPage() {
  // El view es split-screen full-bleed; sin wrapper centrado (hacía tarjeta).
  return <LoginContainer />;
}
