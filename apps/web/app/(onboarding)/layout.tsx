import type { ReactNode } from "react";

// CMP-R004-OBR-Layout — Focus Page para R004 onboarding atleta. Sin sidebar,
// sin Bottom Tab Bar, sin AppHeader. Cada step renderiza su propio WizardShell.
// Per UIUX §8: "Pantalla completa sin sidebar ni navegación principal".
export default function OnboardingLayout({
	children,
}: { children: ReactNode }) {
	return <div data-component-id="CMP-R004-OBR-Layout">{children}</div>;
}
