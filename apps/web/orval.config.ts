import { defineConfig } from 'orval';

/**
 * Genera schemas Zod a partir del OpenAPI real del backend .NET.
 *
 * Qué NO hace, a propósito:
 *  - no genera cliente HTTP (seguimos con ky en lib/api/client.ts)
 *  - no genera hooks de react-query (los escribimos a mano en features/<x>/api/queries/)
 *  - no toca los contratos escritos a mano en features/<x>/api/contracts/
 *
 * Lo generado es material de referencia y de verificación: la fuente de verdad del
 * contrato es el backend, y estos schemas son su proyección mecánica. Cuando el backend
 * cambia de forma, `npm run api:gen:check` falla y señala exactamente qué contrato
 * escrito a mano hay que revisar.
 *
 * El input es el JSON commiteado en api-spec/, no una URL: la generación tiene que ser
 * determinista y funcionar sin backend levantado ni SDK de .NET instalado.
 */
const zodOutput = {
  client: 'zod' as const,
  mode: 'tags-split' as const,
  fileExtension: '.zod.ts',
  override: {
    zod: {
      // El frontend está en zod 3 (`zod@^3.23.8`). `variant: 'mini'` es zod 4 y rompería.
      version: 3 as const,
    },
  },
};

export default defineConfig({
  appApi: {
    input: { target: './api-spec/app-api.json' },
    output: { ...zodOutput, target: './lib/api/generated/app-api' },
  },
  backofficeApi: {
    input: { target: './api-spec/backoffice-api.json' },
    output: { ...zodOutput, target: './lib/api/generated/backoffice-api' },
  },
});
