// Barrel de contracts del feature user-profile.
//
// Solo expone el único endpoint del feature (PUT /users/me/profile).
// Cuando se añadan más, cada uno va en su propio `*.contract.ts` y se
// re-exporta desde aquí (regla vertical slicing TV-526 / TV-527).

export * from './update-profile.contract';
