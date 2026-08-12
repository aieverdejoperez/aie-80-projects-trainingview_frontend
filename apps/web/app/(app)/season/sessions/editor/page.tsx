import { SeasonPathRedirect } from "@/features/planning/seasons";
import { ROUTES } from "@/lib/routes/gen";

// Puente legacy sin slug: /season/sessions/editor → /season/<seasonSlug>/sessions/editor.
export const metadata = {
	title: "Editor sesión · SIKU · TrainingView",
};

export default function Page() {
	return (
		<SeasonPathRedirect to={ROUTES.app.season.bySeason.sessions.editor()} />
	);
}
