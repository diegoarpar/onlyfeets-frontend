FROM node:22-alpine AS base
ENV NEXT_TELEMETRY_DISABLED=1

# ---- Dependencies (includes devDependencies, needed for the build) ----
FROM base AS deps
WORKDIR /usr/app
COPY package*.json ./
RUN npm ci

# ---- Build ----
FROM base AS builder
WORKDIR /usr/app
ENV NODE_ENV=production
COPY --from=deps /usr/app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- Runtime ----
FROM base AS runner
WORKDIR /usr/app
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /usr/app/.next ./.next
COPY --from=builder /usr/app/public ./public
COPY --from=builder /usr/app/next.config.ts ./next.config.ts

USER nextjs

EXPOSE 3002

CMD ["npm", "run", "start"]
