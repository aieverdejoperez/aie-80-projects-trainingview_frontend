import { RegisterStep1 } from '@/components/auth/register-step1';

export const metadata = {
  title: 'Crear cuenta · TrainingView',
  description: 'Únete a TrainingView en menos de 1 minuto. Sin tarjeta.',
};

// PAGE-R002.C006-register-account — Step 1 del flujo de registro nuevo (réplica fiel
// del estilo Figma del usuario, extendido con skills /ui-ux-pro-max + /ui-ux-designer +
// /frontend-ui-ux + /frontend-design + /impeccable). Reemplaza R01.C06 (role select)
// + R01.C07 (form) por un único paso con intent tabs + SSO trio + email + password
// + cupón/licencia mejorado + T&C.
export default function RegisterPage() {
  return <RegisterStep1 />;
}
