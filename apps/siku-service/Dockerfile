FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/siku-service/package.json apps/siku-service/package.json
# @tv/siku es dependencia workspace de este servicio (SIKU_SPEC.md §2.1 v1.2). Sin copiar
# su package.json aquí, `npm install` no lo reconoce como miembro del workspace y trata de
# resolverlo contra el registro npm público (donde no existe) → build roto.
COPY packages/siku/package.json packages/siku/package.json
RUN npm ci --ignore-scripts

FROM base AS builder
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build:siku-service

FROM node:20-alpine AS runner
WORKDIR /app/apps/siku-service
ENV NEXT_TELEMETRY_DISABLED=1
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/siku-service/.next/standalone/apps/siku-service ./
COPY --from=builder /app/apps/siku-service/.next/standalone/node_modules ./node_modules
# El KB markdown de @tv/siku (packages/siku/src/prompt/kb/*.md) viaja en el standalone
# fuera de apps/siku-service. kb-loader.ts lo lee vía fs con una ruta absoluta que
# webpack inlinea en build (`file:///app/packages/siku/src/prompt/kb-loader.ts`), así
# que debe existir en /app/packages/... — destino ABSOLUTO, no relativo al WORKDIR
# (/app/apps/siku-service). Sin este COPY: ENOENT en el primer POST /api/siku/stream.
COPY --from=builder /app/apps/siku-service/.next/standalone/packages /app/packages
COPY --from=builder /app/apps/siku-service/.next/static ./.next/static
# Migraciones F1 (SIKU_LEARNING_SPEC §2.4): el migrador corre en el arranque con
# --if-configured (sin SIKU_DATABASE_URL sale 0 y el server arranca en modo no-op).
# `pg` ya viaja en el node_modules del standalone (lo importa _lib/persistence.ts).
COPY --from=builder /app/apps/siku-service/migrations ./migrations
COPY --from=builder /app/apps/siku-service/scripts/migrate.mjs ./scripts/migrate.mjs

EXPOSE 8080
USER nextjs
CMD ["sh", "-c", "node scripts/migrate.mjs --if-configured && node server.js"]
