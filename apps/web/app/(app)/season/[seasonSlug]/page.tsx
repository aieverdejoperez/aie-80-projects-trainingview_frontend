import { withSeasonSlug } from "@/features/planning/seasons/lib/season-slug";
import { ROUTES } from "@/lib/routes/gen";
import { redirect } from "next/navigation";

// Índice /season/<seasonSlug> (R011) — landing del segmento: redirige a la
// sección por defecto (calendario) de la misma temporada.
export const metadata = {
	title: "Planning · TrainingView",
};

export default async function Page({
	params,
}: { params: Promise<{ seasonSlug: string }> }) {
	const { seasonSlug } = await params;
	redirect(
		withSeasonSlug(ROUTES.app.season.bySeason.programming(), seasonSlug),
	);
}
