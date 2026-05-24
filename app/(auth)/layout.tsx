import type { ReactNode } from 'react';

// CMP-R002-AUTH-Shell — wrapper neutro. Cada página auth gestiona su propio layout
// (R002.C001 split-screen ocupa 100vw; magic-link / 2fa / register / recovery siguen
// patrón centrado vía AuthCenterContainer cuando aplique).
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen bg-[color:var(--color-surface-muted)]"
      data-component-id="CMP-R002-AUTH-Shell"
    >
      {children}
    </div>
  );
}
