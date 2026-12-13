FROM node:26-bookworm-slim AS base
WORKDIR /app

FROM base AS pnpm
RUN npm install -g pnpm@11.16.0
COPY package.json pnpm-lock.yaml ./

FROM pnpm AS prod-deps
RUN pnpm install --frozen-lockfile --prod

FROM pnpm AS build
RUN pnpm install --frozen-lockfile
COPY index.html vite.config.ts ./
COPY src ./src
COPY public ./public
RUN pnpm build

FROM base AS runtime
# Litestream needs the system CA store for HTTPS to Azure; the slim image has none.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=litestream/litestream:0.5.20 /usr/local/bin/litestream /usr/local/bin/litestream
COPY litestream.yml /etc/litestream.yml
COPY package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY src/server ./src/server
RUN mkdir /data && chown node:node /data
ENV NODE_ENV=production DATABASE_PATH=/data/app.db PORT=3000
USER node
EXPOSE 3000
# Litestream restores the database if needed, then runs the app (see litestream.yml).
CMD ["litestream", "replicate"]
