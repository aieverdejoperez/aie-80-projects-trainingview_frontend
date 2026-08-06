"use client";

import {
	CatalogActiveAction,
	CatalogStatusBadge,
} from "@/components/admin/sports-catalog-active-action";
import {
	type SportsCatalogDict,
	sportsCatalogDict,
	useDict,
} from "@/lib/i18n-admin";
import { useState } from "react";
import { useCatalog } from "../_components/catalog-context";
import {
	ActionsCell,
	CatalogTable,
	CodeCell,
	NameCell,
	RowActionButton,
	Th,
} from "../_components/catalog-table";
import { setActivityTypeActive } from "@/features/admin/api/contracts/sports-catalog.contract";

export default function TypesTabPage() {
	const t = useDict(sportsCatalogDict);
	const { activityTypes, openCreate, openEdit, openTranslations } =
		useCatalog();
	const { rows, loading, error, errorMessage, reload } = activityTypes;

	const [query, setQuery] = useState("");
	const q = query.trim().toLowerCase();
	const filtered = q
		? rows.filter(
				(r) =>
					r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q),
			)
		: rows;

	return (
		<CatalogTable
			t={t}
			count={filtered.length}
			searchValue={query}
			onSearchChange={setQuery}
			searchPlaceholder={t.search.placeholder}
			loading={loading}
			error={error}
			errorMessage={errorMessage}
			createLabel={"Crear tipo"} // TODO: i18n
			toolbarActions={null}
			onCreate={() => openCreate("activityType")}
			head={
				<>
					<Th>{t.columns.code}</Th>
					<Th>{t.columns.name}</Th>
					<Th>{t.columns.status}</Th>
					<Th align="right">{t.columns.actions}</Th>
				</>
			}
		>
			{filtered.map((at) => (
				<tr
					key={at.id}
					className="border-t border-[color:var(--color-border-soft)]"
				>
					<CodeCell>{at.code}</CodeCell>
					<NameCell
						inactive={!at.isActive}
						onClick={() => openEdit("activityType", at)}
					>
						{at.name}
					</NameCell>
					<td className="px-3 py-2">
						<CatalogStatusBadge isActive={at.isActive} t={t} />
					</td>
					<ActionsCell>
						<div className="flex justify-end gap-2">
							<RowActionButton
								onClick={() => openEdit("activityType", at)}
								label={t.actions.edit}
							/>
							{/* <RowActionButton
								onClick={() => openTranslations("activityType", at)}
								label={t.actions.translate}
							/> */}
							<CatalogActiveAction
								name={at.name}
								isActive={at.isActive}
								onToggle={async () => {
									await setActivityTypeActive(at.id, !at.isActive);
									reload();
								}}
								t={t}
							/>
						</div>
					</ActionsCell>
				</tr>
			))}
		</CatalogTable>
	);
}
