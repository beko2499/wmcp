FROM node:20-alpine AS base
RUN npm install -g pnpm

WORKDIR /app
COPY package.json pnpm-workspace.yaml ./
COPY packages/db/package.json ./packages/db/
COPY packages/user-portal/package.json ./packages/user-portal/

RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/db ./packages/db
COPY packages/user-portal ./packages/user-portal

RUN pnpm --filter @wmcp/user-portal build

FROM node:20-alpine
WORKDIR /app
COPY --from=base /app/packages/user-portal/.next/standalone ./
COPY --from=base /app/packages/user-portal/.next/static ./packages/user-portal/.next/static
COPY --from=base /app/packages/user-portal/public ./packages/user-portal/public

ENV NODE_ENV=production
CMD ["node", "packages/user-portal/server.js"]
