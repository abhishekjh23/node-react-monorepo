FROM node:22-alpine

# Install wget for healthcheck
RUN apk add --no-cache wget

# pnpm ships with Node via corepack; pin it so the image resolves the same
# versions the committed lockfile was built with.
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@11.20.0 --activate

WORKDIR /app

# Copy workspace root config
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./

# Copy shared package
COPY packages/shared/package.json packages/shared/
COPY packages/shared/src packages/shared/src

# Copy backend
COPY backend/package.json backend/
COPY backend/tsconfig.json backend/tsconfig.build.json backend/
COPY backend/prisma backend/prisma
COPY backend/src backend/src

# Install only the workspaces needed for backend. --frozen-lockfile fails the
# build if package.json and pnpm-lock.yaml disagree, so an image can never be
# built from an unreviewed dependency set.
RUN pnpm install --frozen-lockfile --filter @app/shared... --filter @app/backend...

# Build backend — the Prisma client must be generated first, otherwise the
# query results are untyped and `tsc` fails under `strict`
WORKDIR /app/backend
RUN pnpm prisma:generate
RUN pnpm build

# Copy entrypoint
COPY backend/entrypoint.sh /app/backend/entrypoint.sh
RUN chmod +x /app/backend/entrypoint.sh

ENV PORT=3000
EXPOSE 3000

ENTRYPOINT ["/app/backend/entrypoint.sh"]
