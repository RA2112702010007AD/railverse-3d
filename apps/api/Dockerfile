FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/tsconfig.json ./packages/shared/
COPY apps/api/package.json apps/api/tsconfig.json ./apps/api/

RUN npm ci --workspace=@railverse/shared --workspace=@railverse/api --include-workspace-root

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm --workspace=@railverse/shared run build \
 && npm --workspace=@railverse/api run prisma:generate \
 && npm --workspace=@railverse/api run build

ENV NODE_ENV=production
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:4000/api/v1/health/live || exit 1

CMD ["sh", "-c", "npx --workspace=@railverse/api prisma migrate deploy && npm --workspace=@railverse/api run start"]
