import { z } from 'zod';

// Env validation con Zod (T3 stack pattern). Parsea TODAS las env vars
// en boot. App no arranca si faltan o tipo malo. Reemplaza acceso disperso
// a process.env por imports tipados de `env`.
//
// Por qué: 4 bugs prod consecutivos (2026-06-02) por config drift:
// - MOCK_AUTH_DEFAULT=true en prod
// - API_BASE_URL=localhost:5174 en prod
// - Refs Railway ${{shared.*}} rotas
// - postinstall fabricando .env.local con defaults dev en build prod
//
// Con este schema, cualquier combinación inválida CRASHEA en boot con
// mensaje claro. Imposible que llegue a usuarios.

const booleanString = z.enum(['true', 'false']).transform((v) => v === 'true');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    // Entorno lógico del despliegue, INDEPENDIENTE de NODE_ENV (que Next fija a
    // 'production' en cualquier build desplegado). 'staging' = beta mock-first:
    // permite MSW (NEXT_PUBLIC_MOCK_API=true) aunque sea build de producción.
    NEXT_PUBLIC_APP_ENV: z.enum(['production', 'staging', 'development']).default('production'),
    NEXT_PUBLIC_MOCK_API: booleanString.default('true'),
    NEXT_PUBLIC_MOCK_AUTH_DEFAULT: booleanString.default('false'),
    NEXT_PUBLIC_API_BASE_URL: z.string().url().or(z.literal('')).default(''),
    NEXT_PUBLIC_BACKOFFICE_API_BASE_URL: z.string().url().or(z.literal('')).default(''),
    // apps/siku-service — motor de IA, extraído de apps/web (SIKU_SPEC.md §2.1 v1.2).
    // Vacío en dev = fallback a http://localhost:3300 (ver use-siku-stream.ts).
    NEXT_PUBLIC_SIKU_SERVICE_URL: z.string().url().or(z.literal('')).default(''),
    NEXT_PUBLIC_SIKU_ADMIN_KEY: z.string().default(''),
    NEXT_PUBLIC_DEFAULT_LOCALE: z.string().default('es'),
    // Transporte API conmutable: direct = browser→API pública;
    // proxy = browser→/bff→red privada (API_INTERNAL_ORIGIN). Ver base-url.ts.
    NEXT_PUBLIC_API_TRANSPORT: z.enum(['direct', 'proxy']).default('direct'),
    API_INTERNAL_ORIGIN: z.string().url().or(z.literal('')).default(''),
  })
  .superRefine((data, ctx) => {
    // Regla independiente de entorno: modo proxy exige el origen interno.
    if (
      typeof window === 'undefined' &&
      data.NEXT_PUBLIC_API_TRANSPORT === 'proxy' &&
      !data.API_INTERNAL_ORIGIN
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'NEXT_PUBLIC_API_TRANSPORT=proxy requiere API_INTERNAL_ORIGIN (ej: http://backend.railway.internal:8080)',
        path: ['API_INTERNAL_ORIGIN'],
      });
    }

    if (data.NODE_ENV !== 'production') return;
    // Reglas DURAS en producción — fallan rápido en boot prod, nunca llegan a usuarios.
    // EXCEPCIÓN staging: beta corre mock-first (MSW on) para cargar en mock lo que el
    // backend aún no implementa, y en real lo que sí (vía NEXT_PUBLIC_REAL_APP_MODULES).
    // En PROD real (APP_ENV=production) MSW sigue PROHIBIDO.
    if (data.NEXT_PUBLIC_MOCK_API && data.NEXT_PUBLIC_APP_ENV !== 'staging') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'NEXT_PUBLIC_MOCK_API debe ser false en producción (MSW no debe interceptar). Permitido solo con NEXT_PUBLIC_APP_ENV=staging.',
        path: ['NEXT_PUBLIC_MOCK_API'],
      });
    }
    if (data.NEXT_PUBLIC_MOCK_AUTH_DEFAULT) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'NEXT_PUBLIC_MOCK_AUTH_DEFAULT debe ser false en producción (visitante anónimo va a landing, no /inicio)',
        path: ['NEXT_PUBLIC_MOCK_AUTH_DEFAULT'],
      });
    }
    if (data.NEXT_PUBLIC_APP_ENV === 'production') {
      if (data.NEXT_PUBLIC_API_BASE_URL.includes('localhost')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `NEXT_PUBLIC_API_BASE_URL apunta a localhost en prod: ${data.NEXT_PUBLIC_API_BASE_URL}`,
          path: ['NEXT_PUBLIC_API_BASE_URL'],
        });
      }
      if (data.NEXT_PUBLIC_BACKOFFICE_API_BASE_URL.includes('localhost')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `NEXT_PUBLIC_BACKOFFICE_API_BASE_URL apunta a localhost en prod: ${data.NEXT_PUBLIC_BACKOFFICE_API_BASE_URL}`,
          path: ['NEXT_PUBLIC_BACKOFFICE_API_BASE_URL'],
        });
      }
      if (data.NEXT_PUBLIC_SIKU_SERVICE_URL.includes('localhost')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `NEXT_PUBLIC_SIKU_SERVICE_URL apunta a localhost en prod: ${data.NEXT_PUBLIC_SIKU_SERVICE_URL}`,
          path: ['NEXT_PUBLIC_SIKU_SERVICE_URL'],
        });
      }
    }
    // En modo direct prod la URL pública es obligatoria (sin ella el browser
    // no tiene a dónde llamar). En modo proxy no aplica: usa /bff + red privada.
    if (data.NEXT_PUBLIC_API_TRANSPORT === 'direct' && !data.NEXT_PUBLIC_API_BASE_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'NEXT_PUBLIC_API_BASE_URL requerida en prod con transport=direct (o cambia a transport=proxy)',
        path: ['NEXT_PUBLIC_API_BASE_URL'],
      });
    }
  });

function parseEnv(): z.infer<typeof envSchema> {
  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_MOCK_API: process.env.NEXT_PUBLIC_MOCK_API,
    NEXT_PUBLIC_MOCK_AUTH_DEFAULT: process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT,
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_BACKOFFICE_API_BASE_URL: process.env.NEXT_PUBLIC_BACKOFFICE_API_BASE_URL,
    NEXT_PUBLIC_SIKU_SERVICE_URL: process.env.NEXT_PUBLIC_SIKU_SERVICE_URL,
    NEXT_PUBLIC_SIKU_ADMIN_KEY: process.env.NEXT_PUBLIC_SIKU_ADMIN_KEY,
    NEXT_PUBLIC_DEFAULT_LOCALE: process.env.NEXT_PUBLIC_DEFAULT_LOCALE,
    NEXT_PUBLIC_API_TRANSPORT: process.env.NEXT_PUBLIC_API_TRANSPORT,
    API_INTERNAL_ORIGIN: process.env.API_INTERNAL_ORIGIN,
  });

  if (!parsed.success) {
    // Logueo + crash deterministic. Mensaje claro para devops/Carles en Railway logs.
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    const msg = `[env] Validación de env vars FALLÓ:\n${issues}`;
    console.error(msg);
    throw new Error(msg);
  }

  return parsed.data;
}

export const env = parseEnv();

// deploy-bust 2026-06-17: forzar rebuild para hornear NEXT_PUBLIC_APP_ENV=staging (mock-first beta)
