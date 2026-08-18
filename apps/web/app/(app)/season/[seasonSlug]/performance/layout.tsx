import { AutoSkeleton } from '@/shared/ui';
import dynamic from 'next/dynamic';

// El layout monta PerformanceContainer, que incluye las TabsBar y cachea usePerformanceQuery
const PerformanceContainer = dynamic(
  () =>
    import('@/features/performance').then((m) => ({
      default: m.PerformanceContainer,
    })),
  {
    loading: () => <AutoSkeleton variant="card" lines={6} className="min-h-[60vh]" />,
  },
);

export const metadata = {
  title: 'Performance · TrainingView',
};

export default function PerformanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PerformanceContainer>{children}</PerformanceContainer>;
}
