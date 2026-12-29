# Multi-stage Dockerfile with environment-based execution
# Usage (via docker-compose profiles):
#   Local:        docker-compose --profile local up
#   Development:  docker-compose --profile development up
#   Testing:      docker-compose --profile testing up
#   Staging:      docker-compose --profile staging up
#   UAT:          docker-compose --profile uat up
#   Production:   docker-compose --profile production up
#
# Or build directly with:
#   docker build --target development --build-arg APP_ENV=local -t app:local .
#   docker build --target production --build-arg APP_ENV=production -t app:prod .

# Build arguments for version pinning
ARG NODE_VERSION=24
ARG ALPINE_VERSION=3.21

# Stage 1: Base stage
FROM node:${NODE_VERSION}-alpine${ALPINE_VERSION} AS base

# OCI Labels for better container metadata
LABEL org.opencontainers.image.title="Node Architecture App"
LABEL org.opencontainers.image.description="Node.js application with TypeScript, Express, and Prisma"
LABEL org.opencontainers.image.vendor="Node Architecture Team"
LABEL org.opencontainers.image.source="https://github.com/your-org/node-architecture"
LABEL org.opencontainers.image.licenses="MIT"
LABEL maintainer="team@example.com"

# Set secure npm configurations
ENV NPM_CONFIG_LOGLEVEL=warn \
    NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false \
    NODE_ENV=production \
    HUSKY=0

WORKDIR /app

# Prisma requires OpenSSL on Alpine Linux
RUN apk add --no-cache openssl libc6-compat

# Stage 2: Dependencies stage
FROM base AS dependencies

# Dev deps are required for test/build stages; override production NODE_ENV from base.
ENV NODE_ENV=development \
    HUSKY=0

# Install build dependencies for native modules
RUN apk add --no-cache --virtual .build-deps \
    python3 \
    make \
    g++ \
    && rm -rf /var/cache/apk/*

# package-lock.json must be committed — npm ci requires it (unlike npm install).
COPY package.json package-lock.json ./

# --ignore-scripts skips the prepare/husky hook (not needed in containers).
RUN npm ci --ignore-scripts && \
    npm cache clean --force

# -----------------------------------------------------------------------------
# Helper: copy env templates and rewrite Docker service hostnames
# APP_ENV selects which template becomes the active .env fallback.
# Valid: local | development | testing | staging | uat | production
# -----------------------------------------------------------------------------
# Stage 3: Development stage
FROM dependencies AS development

ARG APP_ENV=local
ENV APP_ENV=${APP_ENV} \
    NOENV=true

# Copy configuration files
COPY tsconfig.json ./
COPY nodemon.json ./

# Copy source code and prisma scripts
COPY src ./src
COPY scripts ./scripts
COPY _templates ./_templates
# Form JSON definitions (and other local storage assets).
# docker-compose also bind-mounts ./uploads for live edits in dev.
COPY uploads ./uploads
COPY .env.example ./
COPY scripts/docker-dev-entrypoint.sh ./scripts/docker-dev-entrypoint.sh

# Patch .env.example for Docker service hostnames, then seed .env + .env.${APP_ENV}
RUN set -eu; \
    sed -i \
      -e 's|@localhost:5432|@postgres:5432|g' \
      -e 's|^REDIS_HOST=localhost|REDIS_HOST=redis|g' \
      -e 's|^DB_HOST=.*|DB_HOST=postgres|g' \
      -e 's|^CASSANDRA_ENABLED=.*|CASSANDRA_ENABLED=true|g' \
      -e 's|^CASSANDRA_CONTACT_POINTS=.*|CASSANDRA_CONTACT_POINTS=cassandra|g' \
      .env.example; \
    cp .env.example .env; \
    cp .env.example ".env.${APP_ENV}"; \
    sed -i 's/\r$//' scripts/docker-dev-entrypoint.sh scripts/ensure-env.sh; \
    chmod +x scripts/docker-dev-entrypoint.sh scripts/ensure-env.sh

EXPOSE 3000

ENTRYPOINT ["/bin/sh", "./scripts/docker-dev-entrypoint.sh"]
# Env bootstrap (scripts/ensure-env.sh) never overwrites existing .env.* files
CMD ["sh", "-c", "npm run prisma:generate && npm run prisma:migrate:deploy && npm run cassandra:init && npm run prisma:seed && npm run \"dev:${APP_ENV}\""]

# Stage 4: Test stage
FROM dependencies AS test

ARG APP_ENV=testing
ENV APP_ENV=${APP_ENV} \
    NODE_ENV=testing \
    NOENV=true

# Copy configuration
COPY tsconfig.json ./
COPY jest.config.js ./

# Copy source code and tests
COPY src ./src

# Copy linting configuration and env template
COPY .eslintrc.js .prettierrc ./
COPY .env.example ./

RUN set -eu; \
    cp .env.example .env; \
    cp .env.example ".env.${APP_ENV}"

# Run linting and formatting checks
RUN npm run validate

# Run tests with testing env file
RUN npm run test:env

# Stage 5: Builder stage (for production)
FROM test AS builder

ENV NODE_ENV=production

# Build TypeScript (tests already passed in previous stage)
RUN npm run build:skip-tests

# Prune dev dependencies after build
RUN npm prune --omit=dev && \
    npm cache clean --force

# Stage 6: Production dependencies (separate for caching)
FROM base AS prod-deps

ENV HUSKY=0

# Copy package files
COPY package.json package-lock.json ./

# Production runtime deps + Prisma CLI/tools for migrate/generate/seed at startup
# dotenv-cli + cross-env required for npm run start:<env> scripts
RUN npm ci --omit=dev --ignore-scripts && \
    npm install --no-save --ignore-scripts \
      prisma@5.15.0 \
      ts-node@10.9.2 \
      tsconfig-paths@4.2.0 \
      dotenv-cli@11.0.0 \
      cross-env@10.1.0 && \
    npm cache clean --force

# Stage 7: Production stage (staging / uat / production)
FROM base AS production

ARG APP_ENV=production
ENV APP_ENV=${APP_ENV} \
    NOENV=true

# Security: Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 -G nodejs

# Security: Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init tini && \
    rm -rf /var/cache/apk/*

# Copy production dependencies from prod-deps stage
COPY --from=prod-deps --chown=nodejs:nodejs /app/node_modules ./node_modules

COPY --chown=nodejs:nodejs package*.json ./

COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist

COPY --chown=nodejs:nodejs src/application/databases ./src/application/databases
COPY --chown=nodejs:nodejs scripts ./scripts
COPY --chown=nodejs:nodejs _templates ./_templates
COPY --chown=nodejs:nodejs uploads ./uploads
COPY --chown=nodejs:nodejs tsconfig.json ./
COPY --chown=nodejs:nodejs .env.example ./

# Patch .env.example for Docker service hostnames, then seed .env + .env.${APP_ENV}
RUN set -eu; \
    sed -i \
      -e 's|@localhost:5432|@postgres:5432|g' \
      -e 's|^REDIS_HOST=localhost|REDIS_HOST=redis|g' \
      -e 's|^DB_HOST=.*|DB_HOST=postgres|g' \
      -e 's|^CASSANDRA_ENABLED=.*|CASSANDRA_ENABLED=true|g' \
      -e 's|^CASSANDRA_CONTACT_POINTS=.*|CASSANDRA_CONTACT_POINTS=cassandra|g' \
      .env.example; \
    cp .env.example .env; \
    cp .env.example ".env.${APP_ENV}"; \
    chown -R nodejs:nodejs .env .env.* .env.example; \
    sed -i 's/\r$//' scripts/ensure-env.sh 2>/dev/null || true; \
    chmod +x scripts/ensure-env.sh 2>/dev/null || true

# Set proper permissions
RUN chmod -R 755 /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check with proper error handling
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD node -e "const http = require('http'); const options = { host: 'localhost', port: 3000, path: '/health', timeout: 5000 }; const req = http.request(options, (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }); req.on('error', () => process.exit(1)); req.on('timeout', () => { req.destroy(); process.exit(1); }); req.end();"

# Use dumb-init as PID 1 for proper signal handling
ENTRYPOINT ["/usr/bin/dumb-init", "--"]

# Env bootstrap prefers existing .env.${APP_ENV}; copies .env.example only if missing
CMD ["sh", "-c", "if [ ! -f \".env.${APP_ENV}\" ] && [ -f .env.example ]; then cp .env.example \".env.${APP_ENV}\"; fi; if [ ! -f .env ]; then if [ -f \".env.${APP_ENV}\" ]; then cp \".env.${APP_ENV}\" .env; elif [ -f .env.example ]; then cp .env.example .env; fi; fi; npm run prisma:generate && npm run prisma:migrate:deploy && npm run cassandra:init && npm run prisma:seed && npm run \"start:${APP_ENV}\""]
