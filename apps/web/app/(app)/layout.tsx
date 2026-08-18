import { AppShell } from "@/components/nav/app-shell";
import { PwaInstallPrompt } from "@/features/notifications/components/PwaInstallPrompt";
import type { ReactNode } from "react";

export default function AppLayout({ children }: { children: ReactNode }) {
	return (
		<AppShell>
			{children}
			<PwaInstallPrompt />
		</AppShell>
	);
}
