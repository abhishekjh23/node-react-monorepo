# ==========================================
# Stage 1: Builder
# ==========================================
FROM node:22-alpine AS builder

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN corepack enable && corepack prepare pnpm@11.20.0 --activate

WORKDIR /app

# Copy workspace configuration
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

# Copy shared package
COPY packages/shared/package.json packages/shared/
COPY packages/shared/src packages/shared/src

# Copy backend source and Prisma schema
COPY backend/package.json backend/
COPY backend/tsconfig.json backend/tsconfig.build.json backend/
COPY backend/prisma backend/prisma
COPY backend/src backend/src

# Install dependencies and build
RUN pnpm install --frozen-lockfile --filter @app/shared... --filter @app/backend...

WORKDIR /app/backend

RUN pnpm prisma:generate
RUN pnpm build

# Prepare an isolated production dependency directory
WORKDIR /app

RUN pnpm --filter @app/backend deploy --prod --legacy /prod/backend
# Generate Prisma Client inside the production dependency directory
RUN cd /prod/backend && ./node_modules/.bin/prisma generate

# ==========================================
# Stage 2: Runtime
# ==========================================
FROM node:22-alpine AS runtime

RUN apk add --no-cache wget

WORKDIR /app/backend

# Copy production dependencies
COPY --from=builder /prod/backend/ ./

# Copy compiled application and Prisma files
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY backend/entrypoint.sh ./entrypoint.sh

RUN chmod +x ./entrypoint.sh

ENV PORT=3000

EXPOSE 3000

ENTRYPOINT ["./entrypoint.sh"]
