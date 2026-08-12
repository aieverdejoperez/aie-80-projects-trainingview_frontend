"use client";

import { ZonesTab } from "@/features/performance";
import type { SportCode } from "@/lib/data/performance-mocks";
import { tabPanelProps } from "@/shared/ui/patterns/tab-bar";
import { parseAsString, useQueryState } from "nuqs";

export default function ZonesProfilePage() {
	const [sport, setSport] = useQueryState(
		"sport",
		parseAsString.withDefault("running"),
	);

	return (
		<div
			{...tabPanelProps("performance", "zones")}
			className="flex flex-col gap-4"
		>
			<ZonesTab
				sport={sport as SportCode}
				onSportChange={(s: SportCode) => setSport(s)}
			/>
		</div>
	);
}
