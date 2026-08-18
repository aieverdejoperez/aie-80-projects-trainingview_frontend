// Sub-feature planning/my-team — mi equipo (R015).
// FRONTEND-FIRST: contrato strict + mock = spec ejecutable (sin backend aún).
export * from "./api/contracts/my-team.contract";
export * from "./api/contracts/member-activity.contract";
export * from "./api/queries";
// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { MyTeamViewProps } from "./components/my-team-view-props";
export { MyTeamContainer } from "./components/my-team-container";
