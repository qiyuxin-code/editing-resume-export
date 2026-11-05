FROM node:22.18-bookworm-slim
WORKDIR /app
RUN npm install -g pnpm@10.14.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/miniprogram/package.json ./apps/miniprogram/package.json
RUN pnpm install --prod --frozen-lockfile --filter editing-resume-export
COPY server ./server
COPY src/lib/importResume.ts ./src/lib/importResume.ts
COPY src/types.ts ./src/types.ts
ENV IMPORT_HOST=0.0.0.0
ENV IMPORT_PORT=3081
USER node
EXPOSE 3081
CMD ["node", "--experimental-strip-types", "server/index.mjs"]
