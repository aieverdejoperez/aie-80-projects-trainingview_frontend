// Barrel de contracts del feature marketplace (R042 — catálogo + carrito + checkout).
//
// Importadores externos consumen desde aquí (o desde `@/features/marketplace`).
// Cada recurso vive en su propio archivo por la regla de vertical slicing.

export * from "./products.contract";
export * from "./cart.contract";
export * from "./checkout.contract";
