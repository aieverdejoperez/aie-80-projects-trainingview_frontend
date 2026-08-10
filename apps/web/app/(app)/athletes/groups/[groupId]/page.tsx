import { AthleteGroupDetailWithMessaging } from '@/components/athletes/athletes-with-messaging';

export const metadata = {
  title: 'Grupo · TrainingView',
};

// PAGE-athletes-group-detail — miembros y tabla del club (ref. Figma 19087-7466).
export default async function Page({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  return <AthleteGroupDetailWithMessaging groupId={groupId} />;
}
