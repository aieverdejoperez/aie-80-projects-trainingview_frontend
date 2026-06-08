// MagicLinkVerifyPage — composición route-level para
// /auth/login/magic-link/verify/[token] (callback del magic-link de LOGIN).
// View v2 incluye su propio shell (split-hero responsive) — sin wrapper.

import { MagicLinkVerifyContainer } from '../components/magic-link-verify-container';

export const metadata = {
  title: 'Acceso · TrainingView',
};

export interface MagicLinkVerifyPageProps {
  token: string;
}

export function MagicLinkVerifyPage({ token }: MagicLinkVerifyPageProps) {
  return <MagicLinkVerifyContainer token={token} />;
}
