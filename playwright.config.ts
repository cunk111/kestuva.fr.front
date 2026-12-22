import { defineConfig, devices } from "@playwright/test"

const PORT = 3100

export default defineConfig({
	testDir: "./e2e",
	forbidOnly: Boolean(process.env.CI),
	retries: 0,
	reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL: `http://localhost:${PORT}`,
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
	webServer: {
		command: `bun run build && bun run start --port ${PORT}`,
		port: PORT,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
})
