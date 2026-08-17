FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/web/scripts apps/web/scripts
# @tv/siku es dependencia workspace de apps/web (SIKU_SPEC.md §2.4/§2.1). Sin copiar su
# package.json aquí, `npm install` no lo reconoce como miembro del workspace y trata de
# resolverlo contra el registro npm público (donde no existe) → build roto. Añadir aquí
# cualquier otro packages/* nuevo del que apps/web pase a depender.
COPY packages/siku-contracts/package.json packages/siku-contracts/package.json
RUN npm ci || npm install
RUN npm install --no-save lightningcss-linux-x64-musl@1.32.0 @tailwindcss/oxide-linux-x64-musl@4.2.4 || true

FROM base AS builder
ARG NODE_ENV=production
ARG NEXT_PUBLIC_MOCK_API=false
ARG NEXT_PUBLIC_MOCK_AUTH_DEFAULT=false
# Entorno lógico: 'staging' permite MSW (mock-first) en build de prod; 'production' lo prohíbe.
ARG NEXT_PUBLIC_APP_ENV=production
# Mock SELECTIVO del app: módulos que pegan al backend real aunque MOCK_API=true
# (solo relevante en beta/staging mock-first; en prod MOCK_API=false ya es todo
# real). Default vacío = sin cambio. Ver shared/auth/real-app-modules.ts.
ARG NEXT_PUBLIC_REAL_APP_MODULES=
ARG NEXT_PUBLIC_API_BASE_URL=https://api.trainingview.es/api/v1
ARG NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=https://backoffice.trainingview.es/api/v1
ARG NEXT_PUBLIC_DEFAULT_LOCALE=es
ARG NEXT_PUBLIC_API_TRANSPORT=direct
ARG API_INTERNAL_ORIGIN=

ENV NODE_ENV=${NODE_ENV}
ENV NEXT_PUBLIC_MOCK_API=${NEXT_PUBLIC_MOCK_API}
ENV NEXT_PUBLIC_MOCK_AUTH_DEFAULT=${NEXT_PUBLIC_MOCK_AUTH_DEFAULT}
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV}
ENV NEXT_PUBLIC_REAL_APP_MODULES=${NEXT_PUBLIC_REAL_APP_MODULES}
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=${NEXT_PUBLIC_BACKOFFICE_API_BASE_URL}
ENV NEXT_PUBLIC_DEFAULT_LOCALE=${NEXT_PUBLIC_DEFAULT_LOCALE}
ENV NEXT_PUBLIC_API_TRANSPORT=${NEXT_PUBLIC_API_TRANSPORT}
ENV API_INTERNAL_ORIGIN=${API_INTERNAL_ORIGIN}

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app/apps/web
ENV NEXT_TELEMETRY_DISABLED=1
ARG NODE_ENV=production
ARG NEXT_PUBLIC_MOCK_API=false
ARG NEXT_PUBLIC_MOCK_AUTH_DEFAULT=false
# Entorno lógico: 'staging' permite MSW (mock-first) en build de prod; 'production' lo prohíbe.
ARG NEXT_PUBLIC_APP_ENV=production
ARG NEXT_PUBLIC_REAL_APP_MODULES=
ARG NEXT_PUBLIC_API_BASE_URL=https://api.trainingview.es/api/v1
ARG NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=https://backoffice.trainingview.es/api/v1
ARG NEXT_PUBLIC_DEFAULT_LOCALE=es
ARG NEXT_PUBLIC_API_TRANSPORT=direct
ARG API_INTERNAL_ORIGIN=

ENV NODE_ENV=${NODE_ENV}
ENV NEXT_PUBLIC_MOCK_API=${NEXT_PUBLIC_MOCK_API}
ENV NEXT_PUBLIC_MOCK_AUTH_DEFAULT=${NEXT_PUBLIC_MOCK_AUTH_DEFAULT}
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV}
ENV NEXT_PUBLIC_REAL_APP_MODULES=${NEXT_PUBLIC_REAL_APP_MODULES}
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_BACKOFFICE_API_BASE_URL=${NEXT_PUBLIC_BACKOFFICE_API_BASE_URL}
ENV NEXT_PUBLIC_DEFAULT_LOCALE=${NEXT_PUBLIC_DEFAULT_LOCALE}
ENV NEXT_PUBLIC_API_TRANSPORT=${NEXT_PUBLIC_API_TRANSPORT}
ENV API_INTERNAL_ORIGIN=${API_INTERNAL_ORIGIN}
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/web/.next/standalone/apps/web ./
COPY --from=builder /app/apps/web/.next/standalone/node_modules ./node_modules
COPY --from=builder /app/apps/web/.next/static ./.next/static
COPY --from=builder /app/apps/web/public ./public
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next

EXPOSE 8080
USER nextjs
CMD ["node", "server.js"]
