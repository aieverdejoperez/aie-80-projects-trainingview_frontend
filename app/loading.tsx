// Root-level streaming fallback. Rendered by Next.js while the matched route's
// server work is in flight. Keep it tiny — it ships in every initial response.

import { Spinner } from '@/shared/ui';

export default function RootLoading() {
  return (
    <div
      className="flex min-h-[200px] items-center justify-center"
      role="status"
      aria-label="Cargando"
    >
      <Spinner size="lg" />
    </div>
  );
}
