FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/back-office/package.json apps/back-office/package.json
COPY apps/back-office/scripts apps/back-office/scripts
COPY apps/web/package.json apps/web/package.json
# @tv/siku es dependencia workspace que entra en el build del back-office a través de los
# mocks de apps/web (lib/api/mocks/browser.ts → features/siku/api/mocks). Sin copiar su
# package.json aquí, `npm install` no lo reconoce como miembro del workspace y trata de
# resolverlo contra el registro npm público (donde no existe) → build roto. Añadir aquí
# cualquier otro packages/* nuevo del que este build pase a depender.
COPY packages/siku/package.json packages/siku/package.json
RUN npm ci

FROM base AS builder
ARG NODE_ENV=production
ARG NEXT_PUBLIC_MOCK_API=false
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:5274/api/v1
ARG NEXT_PUBLIC_REAL_BACKOFFICE_MODULES=

ENV NODE_ENV=${NODE_ENV}
ENV NEXT_PUBLIC_MOCK_API=${NEXT_PUBLIC_MOCK_API}
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_REAL_BACKOFFICE_MODULES=${NEXT_PUBLIC_REAL_BACKOFFICE_MODULES}

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build:back-office

FROM node:20-alpine AS runner
WORKDIR /app/apps/back-office
ENV NEXT_TELEMETRY_DISABLED=1
ARG NODE_ENV=production
ARG NEXT_PUBLIC_MOCK_API=false
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:5274/api/v1
ARG NEXT_PUBLIC_REAL_BACKOFFICE_MODULES=

ENV NODE_ENV=${NODE_ENV}
ENV NEXT_PUBLIC_MOCK_API=${NEXT_PUBLIC_MOCK_API}
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_REAL_BACKOFFICE_MODULES=${NEXT_PUBLIC_REAL_BACKOFFICE_MODULES}
ENV PORT=3200
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/back-office/.next/standalone/apps/back-office ./
COPY --from=builder /app/apps/back-office/.next/standalone/node_modules ./node_modules
COPY --from=builder /app/apps/back-office/.next/static ./.next/static
COPY --from=builder /app/apps/back-office/public ./public

EXPOSE 3200
USER nextjs
CMD ["node", "server.js"]
