# Pin the image by digest in CI: --build-arg NODE_IMAGE=registry.redhat.io/ubi9/nodejs-22-minimal@sha256:<digest>
ARG NODE_IMAGE=registry.redhat.io/ubi9/nodejs-22-minimal:latest

FROM ${NODE_IMAGE} AS build
USER 0
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/tsconfig.json shared/
COPY server/package.json server/tsconfig.json server/
COPY client/package.json client/tsconfig.json client/
RUN npm ci
COPY shared/src shared/src
COPY server/src server/src
COPY client/index.html client/vite.config.ts client/
COPY client/src client/src
RUN npm run build

FROM ${NODE_IMAGE} AS deps
USER 0
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev --workspace shared --workspace server

FROM ${NODE_IMAGE}
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps --chown=1001:0 /app/node_modules node_modules
COPY --from=build --chown=1001:0 /app/shared/package.json shared/package.json
COPY --from=build --chown=1001:0 /app/shared/dist shared/dist
COPY --from=build --chown=1001:0 /app/server/package.json server/package.json
COPY --from=build --chown=1001:0 /app/server/dist server/dist
COPY --from=build --chown=1001:0 /app/client/dist client/dist
USER 1001
EXPOSE 8080
CMD ["node", "server/dist/index.js"]
