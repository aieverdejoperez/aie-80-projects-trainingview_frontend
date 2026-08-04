import { Icon } from "@shared/components/icon";
import { cn } from "@shared/utils";
import { type ReactNode, useMemo, useState } from "react";

export interface Option {
	value: string;
	label: string;
}

export function Field({
	label,
	children,
	action,
}: {
	label: string;
	children: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-1.5">
			<div className="flex items-center justify-between">
				<span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
					{label}
				</span>
				{action}
			</div>
			{children}
		</div>
	);
}

export function SelectField({
	label,
	value,
	onChange,
	options,
	placeholder,
	disabled,
	action,
}: {
	label: string;
	value: string;
	onChange: (v: string) => void;
	options: Option[];
	placeholder: string;
	disabled?: boolean;
	action?: ReactNode;
}) {
	return (
		<Field label={label} action={action}>
			<select
				value={value}
				disabled={disabled}
				onChange={(e) => onChange(e.target.value)}
				className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
			>
				<option value="">{placeholder}</option>
				{options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
		</Field>
	);
}

export function MultiSelectField({
	label,
	options,
	selected,
	onToggle,
	disabled,
	action,
}: {
	label: string;
	options: Option[];
	selected: string[];
	onToggle: (v: string) => void;
	disabled?: boolean;
	action?: ReactNode;
}) {
	const [search, setSearch] = useState("");

	const filteredOptions = useMemo(() => {
		if (!search.trim()) return options;
		const lowerSearch = search.toLowerCase();
		return options.filter((o) => o.label.toLowerCase().includes(lowerSearch));
	}, [options, search]);

	return (
		<Field label={label} action={action}>
			{options.length === 0 ? (
				<p className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[11.5px] text-[color:var(--color-text-muted)]">
					Sin opciones disponibles.
				</p>
			) : (
				<div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-2">
					{options.length > 5 && (
						<div className="relative">
							<div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-[color:var(--color-text-muted)]">
								<Icon name="search" size={12} strokeWidth={2} />
							</div>
							<input
								type="text"
								value={search}
								onChange={(e) => setSearch(e.target.value)}
								disabled={disabled}
								placeholder="Buscar..."
								className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-8 pr-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
							/>
						</div>
					)}
					<div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
						{filteredOptions.length === 0 ? (
							<p className="px-2 py-1.5 text-[11.5px] text-[color:var(--color-text-muted)]">
								No hay resultados para "{search}"
							</p>
						) : (
							filteredOptions.map((o) => {
								const checked = selected.includes(o.value);
								return (
									<button
										key={o.value}
										type="button"
										disabled={disabled}
										onClick={() => onToggle(o.value)}
										aria-pressed={checked}
										className={cn(
											"flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors disabled:opacity-60",
											checked
												? "bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]"
												: "text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)]",
										)}
									>
										<span
											aria-hidden="true"
											className={cn(
												"flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
												checked
													? "border-[color:var(--color-primary)] bg-[color:var(--color-primary)]"
													: "border-[color:var(--color-border)]",
											)}
											style={
												checked
													? { color: "var(--color-on-primary)" }
													: undefined
											}
										>
											{checked && (
												<Icon name="check" size={11} strokeWidth={3} />
											)}
										</span>
										{o.label}
									</button>
								);
							})
						)}
					</div>
				</div>
			)}
		</Field>
	);
}
