FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/back-office/package.json apps/back-office/package.json
COPY apps/back-office/scripts apps/back-office/scripts
COPY apps/web/package.json apps/web/package.json
COPY apps/web/scripts apps/web/scripts
COPY packages/siku-contracts/package.json packages/siku-contracts/package.json
RUN npm ci || npm install
RUN npm install --no-save lightningcss-linux-x64-musl@1.32.0 @tailwindcss/oxide-linux-x64-musl@4.2.4 || true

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
