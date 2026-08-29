import { ChallengeDetailContainer } from '@/features/social-training/challenges/components/challenge-detail-container';

export const metadata = {
  title: 'Reto · TrainingView',
};

// PAGE-social-training-challenge-detail — Figma S8 (`19151:7807`).
// No existía: la lista de retos no tenía un solo enlace y pulsar uno no llevaba a ninguna
// parte.
export default async function Page({
  params,
}: {
  params: Promise<{ challengeId: string }>;
}) {
  const { challengeId } = await params;
  return <ChallengeDetailContainer challengeId={challengeId} />;
}
