// Barrel de contracts del feature auth.
//
// 7 flows separados en archivos individuales + _shared para los tipos
// transversales (User, Token, Session envelope, Error, InitialIntent).
// Parte del refactor TV-526 / TV-527.

export * from './_shared';
export * from './login.contract';
export * from './logout.contract';
export * from './current-user.contract';
export * from './magic-link.contract';
export * from './magic-verify.contract';
export * from './sso.contract';
export * from './register.contract';
export * from './validate-promo.contract';
export * from './verify-email.contract';
export * from './recovery.contract';
export * from './recovery-verify.contract';
export * from './two-fa.contract';
export * from './email-status.contract';
