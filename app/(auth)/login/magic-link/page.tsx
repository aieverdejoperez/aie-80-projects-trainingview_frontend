import { AuthCard } from '@/components/ui/form-field';
import { MagicLinkForm } from '@/components/auth/magic-link-form';

export const metadata = {
  title: 'Acceso sin contraseña · TrainingView',
};

// PAGE-R01.C03-login-magic-link — request magic link + "sent" state in same page.
export default function MagicLinkPage() {
  return (
    <div data-page-id="PAGE-R01.C03-login-magic-link">
      <AuthCard
        eyebrow="PAGE-R01.C03"
        title="Accede sin contraseña"
        subtitle="Recibe un enlace de acceso en tu email."
        frameId="R01.C03"
      >
        <MagicLinkForm />
      </AuthCard>
    </div>
  );
}
