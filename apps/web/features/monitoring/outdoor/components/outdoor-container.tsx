"use client";

// outdoor-container.tsx — wiring de monitoring/outdoor. Cablea useOutdoorLiveQuery y
// renderiza <OutdoorView/>. El view no toca api/ (B8).

import { useOutdoorLiveQuery } from "../api/queries";
import { OutdoorView } from "./outdoor-view";

export function OutdoorContainer() {
	const { data, isPending, isError } = useOutdoorLiveQuery();

	return (
		<OutdoorView
			live={data?.live ?? null}
			loading={isPending}
			error={isError}
		/>
	);
}
