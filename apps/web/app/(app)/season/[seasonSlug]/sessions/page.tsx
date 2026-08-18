import { redirect } from "next/navigation";

import { withSeasonSlug } from "@/features/planning/seasons";
import { ROUTES } from "@/lib/routes/gen";

// PAGE-R012.C001-session-editor — la ruta legacy `/season/<seasonSlug>/sessions`
// redirige a `/season/<seasonSlug>/programming/week/edit`.
export default async function Page({
	params,
}: { params: Promise<{ seasonSlug: string }> }) {
	const { seasonSlug } = await params;
	redirect(
		withSeasonSlug(
			ROUTES.app.season.bySeason.programming.week.edit(),
			seasonSlug,
		),
	);
}
