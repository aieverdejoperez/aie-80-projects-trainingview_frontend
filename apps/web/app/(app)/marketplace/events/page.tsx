import { Heading, Text } from '@/shared/ui';

export const metadata = {
  title: 'Eventos · TrainingView',
};

export default function Page() {
  return (
    <section className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 px-6 text-center">
      <Heading level={1}>Eventos</Heading>
      <Text tone="muted" size="lg">
        Encuentra eventos deportivos. Esta sección está en construcción.
      </Text>
    </section>
  );
}
