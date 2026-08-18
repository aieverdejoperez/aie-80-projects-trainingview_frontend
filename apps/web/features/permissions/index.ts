// Feature PERMISSIONS — concesiones de acceso a datos de otra persona.
//
// Feature PLANA y sin pantalla propia todavía: hoy es capa de contrato + mock + queries.
// Existe porque el modelo de permisos tenía que poder nombrarse desde fuera de
// `planning/my-coaches`, donde estaba encerrado y donde no lo leía nadie.
//
// El VOCABULARIO (los cuatro ámbitos) NO vive aquí sino en `shared/permissions`: las
// features que exponen datos ajenos tienen que poder referirse a él sin importar de otra
// feature (guard B1).
export * from './api/contracts/access-grants.contract';
export * from './api/queries';
