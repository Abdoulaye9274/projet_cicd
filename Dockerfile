# Miroir Google de Docker Hub : évite la limite de téléchargements (429) de Docker Hub
FROM mirror.gcr.io/library/node:24-alpine

# Version publiée (tag Git), fournie par le workflow de release
ARG APP_VERSION=dev

ENV NODE_ENV=production \
    APP_VERSION=$APP_VERSION \
    PORT=3000

WORKDIR /app

COPY package.json server.js ./

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1

CMD ["node", "server.js"]
