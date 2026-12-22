import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
	resolve: {
		// Mirrors the "@/*" path in tsconfig.json, without adding a plugin dependency.
		alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
	},
	test: {
		include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
		environment: "node",
		setupFiles: ["./vitest.setup.ts"],
		coverage: {
			provider: "v8",
			include: ["src/**/*.{ts,tsx}", "scripts/**/*.ts"],
			exclude: [
				"**/*.test.{ts,tsx}",
				// D10: jsdom cannot draw a WebGL canvas. e2e/graphic-scene.spec.ts covers the scene.
				"src/features/landing/graphic-scene/**",
			],
			// D8: the CI fails below 90%.
			thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
		},
	},
})
