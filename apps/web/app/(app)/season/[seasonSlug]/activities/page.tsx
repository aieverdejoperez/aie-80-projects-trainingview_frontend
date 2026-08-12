import { Suspense } from "react";

import { ActivitiesCatalogContainer } from "@/features/planning/activities";
import { AutoSkeleton } from "@/shared/ui";

export const metadata = {
	title: "Catálogo de actividades · TrainingView",
};

export default function Page() {
	// Suspense boundary: el container lee `useSearchParams` (date/from).
	return (
		<Suspense
			fallback={
				<AutoSkeleton
					variant="table"
					rows={6}
					cols={4}
					className="min-h-[60vh]"
				/>
			}
		>
			<ActivitiesCatalogContainer />
		</Suspense>
	);
}
