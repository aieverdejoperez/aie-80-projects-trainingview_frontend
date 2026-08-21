import { CommunityContainer } from '@/features/social-training/components/community-container';

export const metadata = {
  title: 'Mi Tribu · TrainingView',
};

export default function CommunityPage() {
  return (
    <div className="mx-auto max-w-[600px] pb-24">
      <CommunityContainer />
    </div>
  );
}
