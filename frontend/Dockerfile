FROM node:22-alpine AS builder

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

# Copy frontend. Tailwind v4 runs through the Vite plugin and reads its theme
# from src/index.css, so there is no tailwind.config.js or postcss.config.js to
# copy — miss one of those under v3 and the build silently produces no styles.
COPY frontend/package.json frontend/
COPY frontend/tsconfig.json frontend/
COPY frontend/vite.config.ts frontend/
COPY frontend/vite-env.d.ts frontend/
COPY frontend/index.html frontend/
COPY frontend/src frontend/src

# Install only the workspaces needed for frontend. --frozen-lockfile fails the
# build if package.json and pnpm-lock.yaml disagree, so an image can never be
# built from an unreviewed dependency set.
RUN pnpm install --frozen-lockfile --filter @app/shared... --filter @app/frontend...

# Build-time vars consumed by Vite and baked into the static bundle
ARG VITE_BACKEND_URL
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL

# Build frontend
WORKDIR /app/frontend
RUN pnpm build

# Production stage
FROM nginx:1.27-alpine

COPY --from=builder /app/frontend/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
