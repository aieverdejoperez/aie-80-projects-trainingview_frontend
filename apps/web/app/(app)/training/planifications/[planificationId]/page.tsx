import { TrainingResourceDetail } from "@/features/planning/explorer/components/training-resource-detail";

export const metadata = { title: "Planificación · TrainingView" };

export default async function Page({
	params,
}: { params: Promise<{ planificationId: string }> }) {
	const { planificationId } = await params;
	return (
		<TrainingResourceDetail resource="planification" id={planificationId} />
	);
}
