# Stage 1: Compilación TypeScript (Node 22 Alpine)
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Stage 2: Runtime mínimo de producción (sin devDependencies ni código fuente TS)
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Artefactos compilados y guías del asistente IA requeridas por chatGuideLoader.ts
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node docs/chatbot ./docs/chatbot

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "dist/index.js"]
