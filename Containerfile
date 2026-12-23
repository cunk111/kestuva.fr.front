FROM docker.io/oven/bun:1.5.0 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# Distroless: no shell or package manager in the image that runs in production.
FROM docker.io/oven/bun:1.5.0-distroless AS runtime
WORKDIR /app
ENV NODE_ENV=production \
	PORT=3000 \
	HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER 65532
EXPOSE 3000
CMD ["server.js"]
