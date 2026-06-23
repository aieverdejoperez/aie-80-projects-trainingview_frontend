import { Heading, Text } from '@/shared/ui';

export const metadata = {
  title: 'Mis compras · TrainingView',
};

export default function Page() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[640px] flex-col items-center justify-center gap-3 px-6 text-center">
      <Heading level={1}>Mis compras</Heading>
      <Text tone="muted" size="lg">
        Revisa tus compras y reservas. Esta sección está en construcción.
      </Text>
    </section>
  );
}
