FROM oven/bun:1 AS base
WORKDIR /app

FROM base AS frontend-deps
COPY frontend/package.json frontend/bun.lock* ./
RUN bun install --frozen-lockfile

FROM base AS frontend-build
COPY --from=frontend-deps /app/node_modules ./node_modules
COPY frontend ./
RUN bun run build

FROM base AS backend-deps
COPY backend/package.json backend/bun.lock* ./
RUN bun install --frozen-lockfile

FROM base AS production
COPY --from=backend-deps /app/node_modules ./node_modules
COPY backend/src ./src
COPY backend/migrations ./migrations
COPY backend/tsconfig.json ./tsconfig.json
COPY backend/package.json ./package.json
COPY --from=frontend-build /app/dist ./public

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["bun", "run", "start"]
