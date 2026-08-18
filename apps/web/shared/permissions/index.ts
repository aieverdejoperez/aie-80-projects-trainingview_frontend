// Vocabulario de permisos de acceso a datos de OTRA persona.
// Vive en `shared/` para que la feature que concede y las que exponen datos puedan
// nombrarlo sin importarse entre ellas (guard B1). Ver `access-scopes.ts`.
export {
  ACCESS_SCOPES,
  AccessScopeSchema,
  DEFAULT_ACCESS_SCOPES,
  SCOPE_BY_READ,
  SENSITIVE_SCOPES,
  isSensitiveScope,
} from './access-scopes';
export type { AccessScope } from './access-scopes';

// A QUÉ alcanza una relación (todo / una temporada / un grupo). Un solo vocabulario
// donde antes había tres. Ver `relation-target.ts`.
export {
  RelationTargetKindSchema,
  RelationTargetSchema,
  relationTargetName,
} from './relation-target';
export type { RelationTarget, RelationTargetKind } from './relation-target';
