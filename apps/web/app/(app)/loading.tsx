import { AutoSkeleton } from "@/shared/ui";

export default function Loading() {
	return (
		<div
			className="w-full p-6"
			role="status"
			aria-live="polite"
			aria-busy="true"
		>
			<span className="sr-only">Cargando contenido</span>
			<AutoSkeleton variant="calendar" className="min-h-[60vh]" />
		</div>
	);
}
