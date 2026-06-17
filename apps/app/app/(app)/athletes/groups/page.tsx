import { Heading, Text } from '@/shared/ui';

export const metadata = {
  title: 'Grupos · TrainingView',
};

export default function Page() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[640px] flex-col items-center justify-center gap-3 px-6 text-center">
      <Heading level={1}>Grupos</Heading>
      <Text tone="muted" size="lg">
        Organiza a tus atletas en grupos. Esta sección está en construcción.
      </Text>
    </section>
  );
}
