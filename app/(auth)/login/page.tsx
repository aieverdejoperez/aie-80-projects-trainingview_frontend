import { LoginForm } from '@/components/auth/login-form';

export const metadata = {
  title: 'Iniciar sesión · TrainingView',
};

export default function LoginPage() {
  return (
    <section data-page-id="PAGE-R01.C01-login-default" data-figma-frame="R01.C01">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[rgb(79,99,245)] to-[rgb(56,89,247)] text-lg font-bold text-white">
          TV
        </div>
        <h1 className="mb-2 font-[family-name:var(--font-display)] text-4xl font-normal tracking-[-0.025em] text-[color:var(--color-text-strong)]">
          Iniciar sesión
        </h1>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Bienvenido de nuevo a TrainingView
        </p>
      </div>
      <LoginForm />
      <p className="mt-6 text-center text-[12px] text-[color:var(--color-text-faint)]">
        Frame <code className="font-mono">R01.C01</code> · mock auth · cualquier email + password
        válido entra.
      </p>
    </section>
  );
}
