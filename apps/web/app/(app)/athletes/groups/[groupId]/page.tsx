import { AthleteGroupDetailContainer } from '@/features/athletes';

export const metadata = {
  title: 'Grupo · TrainingView',
};

// PAGE-athletes-group-detail — miembros y tabla del club (ref. Figma 19087-7466).
export default async function Page({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  return <AthleteGroupDetailContainer groupId={groupId} />;
}
