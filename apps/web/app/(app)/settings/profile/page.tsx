import { ProfileContainer } from '@/features/account';

// PAGE-R047-profile · Frame Figma R24.C01
// Compromiso explícito Pedro+Martí Daily 2026-05-05 (§2.23) → entregable 2026-05-06.
// Migrado al patrón canónico view/container (feature account): la page solo compone
// el container; la lógica vive en profile-container.tsx y el visual en profile-view.tsx.

export const metadata = {
  title: 'Perfil · TrainingView',
};

export default function Page() {
  return <ProfileContainer />;
}
