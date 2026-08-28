import { TrainingResourceDetail } from "@/features/planning/explorer/components/training-resource-detail";

export const metadata = { title: "Actividad · TrainingView" };

export default async function Page({
	params,
}: { params: Promise<{ activityId: string }> }) {
	const { activityId } = await params;
	return <TrainingResourceDetail resource="activity" id={activityId} />;
}
