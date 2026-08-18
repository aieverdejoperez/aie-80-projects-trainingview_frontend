import { PublicProfileContainer } from '@/features/account';

// PAGE-R021-public-profile — Perfil público de usuario por handle (/u/[handle]).
// Cablea GET users/by-handle/:handle (MSW en dev) vía PublicProfileContainer.
export const metadata = {
  title: 'Perfil público · TrainingView',
};

export default async function Page({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return <PublicProfileContainer handle={handle} />;
}
