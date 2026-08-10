// Feature ATLETAS — roster del entrenador (todos, grupos y solicitudes).
// FRONTEND-FIRST: contrato strict + mock = spec ejecutable (el AppApi aún no tiene
// endpoints de roster).
export * from './api/contracts/athletes.contract';
export * from './api/contracts/athlete-invite-candidates.contract';
export * from './api/queries';

export { AthletesContainer } from './components/athletes-container';
export { AthleteGroupsContainer } from './components/athlete-groups-container';
export { AthleteGroupDetailContainer } from './components/athlete-group-detail-container';
export { AthleteRequestsContainer } from './components/athlete-requests-container';

export type { AthletesViewProps } from './components/athletes-view-props';
export type { AthleteGroupsViewProps } from './components/athlete-groups-view-props';
export type { AthleteGroupDetailViewProps } from './components/athlete-group-detail-view-props';
export type { AthleteRequestsViewProps } from './components/athlete-requests-view-props';

export {
  COMPLIANCE_GOOD,
  COMPLIANCE_WARN,
  complianceLevel,
  compliancePct,
  formatEur,
  formatLoadDeviation,
  formatNextSession,
  formatRelative,
  loadDeviationLevel,
} from './lib/athlete-health';
