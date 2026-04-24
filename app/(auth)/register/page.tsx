import { AuthCard } from '@/components/ui/form-field';
import { RoleSelect } from '@/components/auth/role-select';

export const metadata = {
  title: 'Crear cuenta · TrainingView',
};

// PAGE-R01.C06-register-role-select — step 1 of register flow.
export default function RegisterRolePage() {
  return (
    <div data-page-id="PAGE-R01.C06-register-role-select">
      <AuthCard
        eyebrow="PAGE-R01.C06"
        title="¿Cómo vas a usar TrainingView?"
        subtitle="Elige tu perfil para personalizar el registro."
        frameId="R01.C06"
      >
        <RoleSelect />
      </AuthCard>
    </div>
  );
}
