# SyncMedia Indonesia site — production image.
# Node serves the static site (SyncMedia-website4/) and runs api/contact.js. Mail settings come
# from the environment at runtime (see docker-compose.yml); nothing private is baked into the image.
FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app

# Dependencies first, so this layer is reused when only the site changes.
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# App code only (.dockerignore keeps .env files, the raw export and backups out of the build context).
COPY --chown=node:node scripts/dev-server.js ./scripts/
COPY --chown=node:node api ./api
COPY --chown=node:node SyncMedia-website4 ./SyncMedia-website4

USER node
EXPOSE 8765

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1:8765/ || exit 1

CMD ["node", "scripts/dev-server.js", "8765"]
