"use client";

// live-container.tsx — wiring del visor en vivo por PIN. Cablea la query de
// polling y renderiza <LiveView/> (puro). El view no toca api/ (B8).

import { useLiveTelemetryQuery } from "../api/queries";
import { LiveView } from "./live-view";

export function LiveContainer({ pin }: { pin: string }) {
	const { data, isPending, isError } = useLiveTelemetryQuery(pin);

	return (
		<LiveView
			pin={pin}
			telemetry={data ?? null}
			loading={isPending}
			error={isError}
		/>
	);
}
