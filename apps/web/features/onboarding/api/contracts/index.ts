// Barrel de contracts del feature Onboarding atleta (R004).
//
// 6 endpoints + esquemas compartidos. Vertical slicing (TV-527).

export * from "./_shared";
export * from "./get-progress.contract";
export * from "./save-step.contract";
export * from "./skip-all.contract";
export * from "./skip-step.contract";
export * from "./complete.contract";
export * from "./complete-extras.contract";
export * from "./integration-oauth-start.contract";
export * from "./sync-profile.contract";
// R005 coach/pro — KYC + invitación (dominios aparte, TODO(Pedro) transport real).
export * from "./kyc.contract";
export * from "./coach-invite.contract";
