// Barrel de contracts del feature user-profile.
//
// Un archivo `*.contract.ts` por endpoint (regla vertical slicing TV-526 / TV-527):
//   · update-profile  → PUT  /users/me/profile
//   · sport-profiles  → GET  /users/me/profile (solo `sports[]`, de donde sale el
//                       sportProfileId que necesitan las zonas)
//   · zones           → GET/PUT /users/me/sports/{sportProfileId}/zones[/{zoneId}]

export * from './sport-profiles.contract';
export * from './update-profile.contract';
export * from './zones.contract';
