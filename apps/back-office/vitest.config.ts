import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AliasOptions } from 'vite';
import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const webDir = path.resolve(rootDir, '../web');

export default defineConfig({
  resolve: {
    alias: [
      { find: '@shared', replacement: path.resolve(webDir, 'shared') },
      {
        // Réplica del tsconfig: "@/*": ["./*", "../web/*"] — resuelve primero en
        // back-office y cae a apps/web (necesario para archivos de ../web/shared
        // que importan con su propio alias "@/", p.ej. shared/api/index.ts).
        find: /^@\//,
        replacement: '',
        async customResolver(source, importer, options) {
          for (const base of [rootDir, webDir]) {
            const resolved = await this.resolve(path.resolve(base, source), importer, {
              ...options,
              skipSelf: true,
            });
            if (resolved) return resolved;
          }
          return null;
        },
      },
    ] as AliasOptions,
  },
  test: {
    environment: 'node',
  },
});
