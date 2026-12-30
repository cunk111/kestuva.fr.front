import { defineConfig, devices } from "@playwright/test"
import { seenHintState } from "./e2e/seen-hint-state"

const PORT = 3100
const SITE = `http://localhost:${PORT}`
const BACK_PORT = 4100
const BACK = `http://127.0.0.1:${BACK_PORT}`

export default defineConfig({
	testDir: "./e2e",
	forbidOnly: Boolean(process.env.CI),
	retries: 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: SITE,
		storageState: seenHintState(SITE),
		trace: "retain-on-failure",
	},
	projects: [
		{
			name: "desktop-chromium",
			use: {
				...devices["Desktop Chrome"],
				launchOptions: {
					// CI runners have no GPU: WebGL runs on SwiftShader, Chromium's software renderer.
					args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
				},
			},
		},
	],
	webServer: [
		{
			// The real back and a real database (T5).
			command: `scripts/start-test-back.sh ${SITE} ${BACK_PORT}`,
			url: `${BACK}/demo-user`,
			reuseExistingServer: !process.env.CI,
			timeout: 180_000,
			// Lets the script remove its containers.
			gracefulShutdown: { signal: "SIGTERM", timeout: 20_000 },
		},
		{
			command: `bun run build && bun run start --port ${PORT}`,
			env: { BACK_URL: BACK },
			port: PORT,
			reuseExistingServer: !process.env.CI,
			timeout: 120_000,
		},
	],
})
