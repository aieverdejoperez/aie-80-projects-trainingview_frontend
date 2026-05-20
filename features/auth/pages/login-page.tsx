// LoginPage — the route-level composition. App router `app/(auth)/login/page.tsx`
// renders this component. Keeping page composition here (inside the feature)
// instead of inline in `app/` means the route file stays one line and the
// feature owns its own layout decisions.

import { LoginForm } from '../components/login-form'

export function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-10">
      <LoginForm />
    </main>
  )
}
