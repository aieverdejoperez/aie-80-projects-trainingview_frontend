// Feature `invitations` — la BANDEJA de invitaciones recibidas y la LANDING del enlace.
//
// FRONTEND-FIRST: contrato strict + mock con estado mutable = spec ejecutable (sin backend
// aún). Es la pantalla de llegada que no existía en todo el producto: se podía invitar
// desde tres sitios y no había dónde caer.
export * from './api/contracts/received-invitations.contract';
export * from './api/queries';

// Capa UI (split view/container): view puro (B8) + container que cablea el contrato.
export type { InvitationsInboxViewProps } from './components/invitations-inbox-view-props';
export { InvitationsInboxContainer } from './components/invitations-inbox-container';
export type {
  InvitationLandingStatus,
  InvitationLandingViewProps,
} from './components/invitation-landing-view-props';
export { InvitationLandingContainer } from './components/invitation-landing-container';
