import { TrainingResourceDetail } from "@/features/planning/explorer/components/training-resource-detail";

export const metadata = { title: "Temporada · TrainingView" };

export default async function Page({
	params,
}: { params: Promise<{ seasonId: string }> }) {
	const { seasonId } = await params;
	return <TrainingResourceDetail resource="season" id={seasonId} />;
}
