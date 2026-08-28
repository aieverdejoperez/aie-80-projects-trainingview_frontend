"use client";

// reports-container.tsx — wiring de business/reports. Cablea useBusinessReportsQuery
// (solo lectura) y renderiza <ReportsView/>.

import { useBusinessReportsQuery } from "../api/queries";
import { ReportsView } from "./reports-view";

export function ReportsContainer() {
	const { data, isPending, isError } = useBusinessReportsQuery();

	return (
		<ReportsView data={data ?? null} loading={isPending} error={isError} />
	);
}
