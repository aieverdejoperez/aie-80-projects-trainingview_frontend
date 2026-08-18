import { SettingsShell } from "@/components/settings/settings-shell";

// LAYOUT-R24-Settings — wrapper compartido para /settings/*.
// Sidebar interno con SETTINGS_NAV + content area (UIUX Master Spec R24).

export default function SettingsLayout({
	children,
}: { children: React.ReactNode }) {
	return <SettingsShell>{children}</SettingsShell>;
}
