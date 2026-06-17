import { Heading, Text } from '@/shared/ui';

export const metadata = {
  title: 'Centros · TrainingView',
};

export default function Page() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[640px] flex-col items-center justify-center gap-3 px-6 text-center">
      <Heading level={1}>Centros</Heading>
      <Text tone="muted" size="lg">
        Descubre centros deportivos. Esta sección está en construcción.
      </Text>
    </section>
  );
}
