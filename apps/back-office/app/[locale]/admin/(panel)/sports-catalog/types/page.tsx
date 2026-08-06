"use client";

import { Info } from "lucide-react";

export default function TypesPage() {
	return (
		<div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] py-24 text-center">
			<div className="flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--color-surface)] shadow-sm">
				<Info className="h-6 w-6 text-[color:var(--color-text-muted)]" />
			</div>
			<h2 className="mt-4 text-sm font-semibold text-[color:var(--color-text-strong)]">
				Próximamente: Tipos de Actividad
			</h2>
			<p className="mt-2 max-w-sm text-xs text-[color:var(--color-text-muted)] leading-relaxed">
				Esta sección agrupará los deportes en categorías principales como Deportes, Alimentación o Estilo de Vida.
			</p>
		</div>
	);
}
