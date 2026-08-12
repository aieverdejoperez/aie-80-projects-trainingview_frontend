"use client";

// indoor-container.tsx — wiring de monitoring/indoor. Cablea useIndoorLiveQuery y
// renderiza <IndoorView/>. El view no toca api/ (B8).

import { useIndoorLiveQuery } from "../api/queries";
import { IndoorView } from "./indoor-view";

export function IndoorContainer() {
	const { data, isPending, isError } = useIndoorLiveQuery();

	return (
		<IndoorView live={data?.live ?? null} loading={isPending} error={isError} />
	);
}
