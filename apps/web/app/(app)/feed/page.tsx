import { FeedContainer } from '@/features/feed';

export const metadata = {
  title: 'Feed Social · TrainingView',
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[600px] pb-24">
      <FeedContainer />
    </div>
  );
}
