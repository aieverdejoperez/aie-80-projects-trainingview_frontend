"use client";

// gamification-container.tsx — wiring de social-training/gamification. Cablea
// useGamificationSummaryQuery (read-only) y renderiza <GamificationView/>. Sin
// mutaciones: es una pantalla de lectura.

import { useGamificationSummaryQuery } from "../api/queries";
import { GamificationView } from "./gamification-view";

export function GamificationContainer() {
	const { data, isPending, isError } = useGamificationSummaryQuery();

	return (
		<GamificationView
			summary={data ?? null}
			loading={isPending}
			error={isError}
		/>
	);
}
