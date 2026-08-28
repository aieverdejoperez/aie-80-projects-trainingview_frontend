import { redirect } from "next/navigation";

import { withSeasonSlug } from "@/features/planning/seasons";
import { ROUTES } from "@/lib/routes/gen";

export default async function Page({
	params,
}: { params: Promise<{ seasonSlug: string }> }) {
	const { seasonSlug } = await params;
	redirect(
		withSeasonSlug(
			ROUTES.app.season.bySeason.programming.week.view(),
			seasonSlug,
		),
	);
}
