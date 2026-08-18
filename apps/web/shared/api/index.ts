// shared/api — superficie pública del cliente HTTP para consumidores cross-app.
// Re-export de la implementación actual en lib/api (transicional). Todo named
// export, sin defaults: `export *` no arrastra nada no deseado.
export * from "@/lib/api/client";
export * from "@/lib/api/base-url";
export * from "@/lib/api/api-error";
