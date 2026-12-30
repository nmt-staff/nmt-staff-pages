FROM node:20-slim AS builder
WORKDIR /app
COPY package*.json tsconfig.json vite.config.ts postcss.config.js tailwind.config.ts ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5785
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
EXPOSE 5785
USER node
CMD ["node", "dist/index.js"]
