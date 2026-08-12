// Barrel público del feature account (estructura plana).
//
// Re-exporta contratos + queries del feature, y los containers de las pantallas de
// settings (split view/container). Los handlers MSW NO se exportan aquí (viven en
// api/mocks) para no arrastrar `msw` al bundle de componentes.

export * from "./api/contracts";
export * from "./api/queries";
export * from "@/shared/athlete-profile";

// Capa UI (split view/container): containers que cablean los contratos.
export { ProfileContainer } from "./components/profile-container";
export { SecurityContainer } from "./components/security-container";
export { TwoFactorPanel } from "./components/two-factor-panel";
export { NotificationsContainer } from "./components/notifications-container";
export { IntegrationsContainer } from "./components/integrations-container";
export { PreferencesContainer } from "./components/preferences-container";
export { PrivacyContainer } from "./components/privacy-container";
export { SubscriptionContainer } from "./components/subscription-container";
export { PublicProfileContainer } from "./components/public-profile-container";

// Contratos visuales (view-props) — útiles para tests del view.
export type { ProfileViewProps } from "./components/profile-view-props";
export type { SecurityViewProps } from "./components/security-view-props";
export type { NotificationsViewProps } from "./components/notifications-view-props";
export type { IntegrationsViewProps } from "./components/integrations-view-props";
export type { PreferencesViewProps } from "./components/preferences-view-props";
export type { PrivacyViewProps } from "./components/privacy-view-props";
export type { SubscriptionViewProps } from "./components/subscription-view-props";
export type { PublicProfileViewProps } from "./components/public-profile-view-props";
