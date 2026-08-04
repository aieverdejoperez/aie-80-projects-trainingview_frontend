// Root-level streaming fallback del backoffice app (apps/backoffice/, puerto :3200).
// Rendered by Next.js while the matched route's server work is in flight.
// Mantiene la sidebar visible mientras la pantalla activa compone, especialmente
// útil en pantallas grandes (users, moderation, audit, billing, kyc) que cargan
// tablas o gráficos.

import { AutoSkeleton } from "@shared/ui";

export default function RootLoading() {
	return (
		<AutoSkeleton variant="table" rows={6} cols={4} className="min-h-[300px]" />
	);
}
