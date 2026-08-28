"use client";

// contracts-container.tsx — wiring de train-link/contracts. Cablea useContractsQuery
// y renderiza <ContractsView/>. Pantalla display-only (sin mutations en v0).

import { useContractsQuery } from "../api/queries";
import { ContractsView } from "./contracts-view";

export function ContractsContainer() {
	const { data, isPending, isError } = useContractsQuery();

	return (
		<ContractsView
			contracts={data?.contracts ?? []}
			loading={isPending}
			error={isError}
		/>
	);
}
