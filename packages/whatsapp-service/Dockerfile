FROM node:20-alpine AS base
RUN npm install -g pnpm

WORKDIR /app
COPY package.json pnpm-workspace.yaml ./
COPY packages/db/package.json ./packages/db/
COPY packages/whatsapp-service/package.json ./packages/whatsapp-service/

RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/db ./packages/db
COPY packages/whatsapp-service ./packages/whatsapp-service

RUN pnpm --filter @wmcp/whatsapp-service build

FROM node:20-alpine
RUN npm install -g pnpm

WORKDIR /app
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/packages ./packages
COPY --from=base /app/package.json ./

ENV NODE_ENV=production
CMD ["node", "packages/whatsapp-service/dist/index.js"]
