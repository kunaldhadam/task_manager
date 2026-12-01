FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma7.config.ts tsconfig.json ./
COPY src ./src

ENV DATABASE_URL=postgresql://task_manager:build_only@localhost:5432/task_manager?schema=public
RUN npm run build

EXPOSE 5000

CMD ["sh", "-c", "npm run db:deploy && npm run db:seed && npm start"]
